// app/customer/products/[id]/page.tsx

'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  FiArrowLeft, 
  FiHeart, 
  FiShoppingCart, 
  FiStar, 
  FiTruck, 
  FiRefreshCw, 
  FiShield,
  FiMinus,
  FiPlus,
  FiShare2,
  FiCheckCircle,
  FiMessageSquare,
  FiThumbsUp,
  FiClock,
  FiUser,
  FiEdit2,
  FiTrash2,
  FiX,
  FiAlertCircle
} from 'react-icons/fi';
import { useCart } from '@/components/layout/CartProvider';
import { useAuth } from '@/app/context/AuthContext';
import { formatPrice } from '@/utils/currency';

interface Variation {
  variant_id: number;
  size: string;
  color: string;
  shape: string;
  price: number;
  product_price?: number;
  variant_price?: number;
  quantity_in_stock: number;
  reorder_level: number;
}

interface Product {
  product_id: number;
  product_name: string;
  price: number;
  product_price?: number;
  original_price?: number;
  description: string;
  image_url: string;
  brand_name: string;
  category_name: string;
  stock_quantity: number;
  average_rating?: number;
  total_reviews?: number;
  is_active: boolean;
  variations?: Variation[];
  images?: any[];
}

interface Review {
  review_id: number;
  customer_id: number;
  variant_id: number;
  rating: number;
  comment: string;
  review_date: string;
  customer_name?: string;
  username?: string;
}

interface ReviewSummary {
  total: number;
  average: string;
  distribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { addToCart, refreshCartCount } = useCart();
  
  const productId = params.id as string;
  
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [selectedVariant, setSelectedVariant] = useState<Variation | null>(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  // Review states
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewPage, setReviewPage] = useState(1);
  const [totalReviewPages, setTotalReviewPages] = useState(1);
  const [userReview, setUserReview] = useState<Review | null>(null);
  
  // Review form states
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewHover, setReviewHover] = useState(0);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [editingReview, setEditingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingReview, setDeletingReview] = useState(false);

  const hasVariations = product?.variations && product.variations.length > 0;

  useEffect(() => {
    if (productId) {
      fetchProduct();
    }
  }, [productId]);

  useEffect(() => {
    if (product && selectedVariant) {
      fetchReviews();
      fetchReviewSummary();
      if (isAuthenticated) {
        checkUserReview();
      }
    }
  }, [product, selectedVariant, isAuthenticated]);

  useEffect(() => {
    if (product && isAuthenticated) {
      checkWishlistStatus();
    }
  }, [product, isAuthenticated]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const res = await fetch(`http://localhost:5000/api/customer/products/${productId}`);
      
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('Product not found');
        }
        throw new Error('Failed to fetch product');
      }
      
      const data = await res.json();
      
      const productData = data.product || data.data || data;
      setProduct(productData);
      
      if (productData.image_url) {
        setSelectedImage(productData.image_url);
      } else if (productData.images && productData.images.length > 0) {
        setSelectedImage(productData.images[0].image_url);
      }
      
      if (productData.variations && productData.variations.length > 0) {
        setSelectedVariant(productData.variations[0]);
      }
      
    } catch (err: any) {
      console.error('Error fetching product:', err);
      setError(err.message || 'Failed to load product');
    } finally {
      setLoading(false);
    }
  };

  // ✅ Fetch reviews for the product
  const fetchReviews = async (page = 1) => {
    if (!selectedVariant) return;
    
    setReviewsLoading(true);
    try {
      const limit = 5;
      const offset = (page - 1) * limit;
      
      const res = await fetch(
        `http://localhost:5000/api/reviews/product/${selectedVariant.variant_id}?limit=${limit}&offset=${offset}`
      );
      
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
        setTotalReviewPages(data.total_pages || 1);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setReviewsLoading(false);
    }
  };

  // ✅ Fetch review summary
  const fetchReviewSummary = async () => {
    if (!selectedVariant) return;
    
    try {
      const res = await fetch(
        `http://localhost:5000/api/reviews/product/${selectedVariant.variant_id}/summary`
      );
      
      if (res.ok) {
        const data = await res.json();
        setReviewSummary(data.summary);
      }
    } catch (error) {
      console.error('Error fetching review summary:', error);
    }
  };

  // ✅ Check if user has already reviewed
  const checkUserReview = async () => {
    if (!selectedVariant || !isAuthenticated) return;
    
    try {
      const token = localStorage.getItem('customerToken');
      const res = await fetch(
        `http://localhost:5000/api/reviews/check/${selectedVariant.variant_id}`,
        {
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );
      
      if (res.ok) {
        const data = await res.json();
        if (data.already_reviewed && data.review) {
          setUserReview(data.review);
        } else {
          setUserReview(null);
        }
      }
    } catch (error) {
      console.error('Error checking user review:', error);
    }
  };

  const checkWishlistStatus = async () => {
    const token = localStorage.getItem('customerToken');
    if (!token || !product) return;

    try {
      const variantId = selectedVariant?.variant_id || 
                        product.variations?.[0]?.variant_id;
      
      if (!variantId) return;

      const res = await fetch(`http://localhost:5000/api/customer/wishlist/check/${variantId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        setIsWishlisted(data.in_wishlist || false);
      }
    } catch (error) {
      console.error('Error checking wishlist:', error);
    }
  };

  const toggleWishlist = async () => {
    if (!isAuthenticated) {
      alert('Please login to add to wishlist');
      router.push('/customer/login');
      return;
    }

    if (!product) return;

    const variantId = selectedVariant?.variant_id || 
                      product.variations?.[0]?.variant_id;

    if (!variantId) {
      alert('No variant available for this product');
      return;
    }

    setWishlistLoading(true);

    try {
      const token = localStorage.getItem('customerToken');
      
      if (isWishlisted) {
        const res = await fetch(`http://localhost:5000/api/customer/wishlist/${variantId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.ok) {
          setIsWishlisted(false);
          window.dispatchEvent(new Event('wishlistUpdated'));
        } else {
          const error = await res.json();
          alert(error.message || 'Failed to remove from wishlist');
        }
      } else {
        const res = await fetch(`http://localhost:5000/api/customer/wishlist/add`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ product_id: product.product_id })
        });

        if (res.ok) {
          setIsWishlisted(true);
          window.dispatchEvent(new Event('wishlistUpdated'));
        } else {
          const error = await res.json();
          alert(error.message || 'Failed to add to wishlist');
        }
      }
    } catch (error) {
      console.error('Error toggling wishlist:', error);
      alert('Failed to update wishlist');
    } finally {
      setWishlistLoading(false);
    }
  };

  // ✅ Submit review
  const handleSubmitReview = async () => {
    if (!isAuthenticated) {
      alert('Please login to submit a review');
      router.push('/customer/login');
      return;
    }

    if (reviewRating === 0) {
      setReviewError('Please select a rating');
      return;
    }

    if (!selectedVariant) {
      setReviewError('No product variant selected');
      return;
    }

    setSubmittingReview(true);
    setReviewError(null);
    setReviewSuccess(null);

    try {
      const token = localStorage.getItem('customerToken');
      
      const url = editingReview 
        ? `http://localhost:5000/api/reviews/${userReview?.review_id}`
        : 'http://localhost:5000/api/reviews';
      
      const method = editingReview ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          variant_id: selectedVariant.variant_id,
          rating: reviewRating,
          comment: reviewComment.trim() || null
        })
      });

      const data = await res.json();

      if (res.ok) {
        setReviewSuccess(data.message || 'Review submitted successfully!');
        setReviewRating(0);
        setReviewComment('');
        setShowReviewForm(false);
        setEditingReview(false);
        
        // Refresh reviews
        await fetchReviews();
        await fetchReviewSummary();
        await checkUserReview();
        
        // Reset form after delay
        setTimeout(() => setReviewSuccess(null), 3000);
      } else {
        setReviewError(data.message || 'Failed to submit review');
      }
    } catch (error) {
      console.error('Error submitting review:', error);
      setReviewError('Failed to submit review. Please try again.');
    } finally {
      setSubmittingReview(false);
    }
  };

  // ✅ Delete review
  const handleDeleteReview = async () => {
    if (!userReview || !isAuthenticated) return;

    setDeletingReview(true);
    try {
      const token = localStorage.getItem('customerToken');
      
      const res = await fetch(`http://localhost:5000/api/reviews/${userReview.review_id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        setUserReview(null);
        setShowDeleteConfirm(false);
        await fetchReviews();
        await fetchReviewSummary();
        setReviewSuccess('Review deleted successfully!');
        setTimeout(() => setReviewSuccess(null), 3000);
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to delete review');
      }
    } catch (error) {
      console.error('Error deleting review:', error);
      alert('Failed to delete review');
    } finally {
      setDeletingReview(false);
    }
  };

  // ✅ Start editing review
  const startEditingReview = () => {
    if (userReview) {
      setReviewRating(userReview.rating);
      setReviewComment(userReview.comment || '');
      setEditingReview(true);
      setShowReviewForm(true);
      setReviewError(null);
    }
  };

  // ✅ Cancel review form
  const cancelReviewForm = () => {
    setShowReviewForm(false);
    setEditingReview(false);
    setReviewRating(0);
    setReviewComment('');
    setReviewError(null);
  };

  const handleQuantityChange = (delta: number) => {
    setQuantity(prev => Math.max(1, prev + delta));
  };

  const getProductPrice = (product: Product): number => {
    if (!product) return 0;
    return Number(product.price || product.product_price || product.original_price || 0);
  };

  const getVariantPrice = (variant: Variation): number => {
    if (!variant) return 0;
    return Number(variant.price || variant.product_price || variant.variant_price || 0);
  };

  const getCurrentPrice = (): number => {
    if (selectedVariant) {
      const variantPrice = getVariantPrice(selectedVariant);
      if (variantPrice > 0) return variantPrice;
    }
    if (product) {
      return getProductPrice(product);
    }
    return 0;
  };

  const getAvailableStock = (): number => {
    if (selectedVariant) {
      return selectedVariant.quantity_in_stock || 0;
    }
    return product?.stock_quantity || 0;
  };

  const isVariantOutOfStock = (): boolean => {
    if (selectedVariant) {
      return selectedVariant.quantity_in_stock <= 0;
    }
    return (product?.stock_quantity || 0) <= 0;
  };

  const getVariationDisplay = (variation: Variation): string => {
    const parts = [];
    if (variation.size) parts.push(variation.size);
    if (variation.color) parts.push(variation.color);
    if (variation.shape) parts.push(variation.shape);
    return parts.join(' - ') || 'Default';
  };

  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      alert('Please login to add items to cart');
      router.push('/customer/login');
      return;
    }

    if (!product) return;
    
    if (hasVariations && !selectedVariant) {
      alert('Please select a variant first!');
      return;
    }

    const availableStock = getAvailableStock();
    if (availableStock <= 0) {
      alert('Sorry, this product is out of stock!');
      return;
    }

    if (quantity > availableStock) {
      alert(`Only ${availableStock} items available in stock!`);
      return;
    }

    setAddingToCart(true);
    
    try {
      const variantId = selectedVariant?.variant_id ?? undefined;
      const success = await addToCart(product.product_id, quantity, variantId);
      
      if (success) {
        const variantDisplay = selectedVariant 
          ? ` (${getVariationDisplay(selectedVariant)})` 
          : '';
        alert(`✅ Added ${quantity} x ${product.product_name}${variantDisplay} to cart!`);
        await refreshCartCount();
        window.dispatchEvent(new Event('cartUpdated'));
      } else {
        alert('Failed to add to cart. Please try again.');
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      alert('Failed to add to cart. Please try again.');
    } finally {
      setAddingToCart(false);
    }
  };

  // ✅ Render star rating
  const renderStars = (rating: number, size: number = 16) => {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    
    return (
      <div className="flex items-center gap-0.5">
        {[...Array(5)].map((_, i) => (
          <FiStar
            key={i}
            size={size}
            className={`${
              i < fullStars ? 'fill-yellow-400 text-yellow-400' :
              i === fullStars && hasHalfStar ? 'fill-yellow-400 text-yellow-400' : 
              'text-yellow-400'
            }`}
            style={i === fullStars && hasHalfStar ? { clipPath: 'inset(0 50% 0 0)' } : {}}
          />
        ))}
      </div>
    );
  };

  // ✅ Render review form stars (interactive)
  const renderReviewStars = () => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setReviewRating(star)}
            onMouseEnter={() => setReviewHover(star)}
            onMouseLeave={() => setReviewHover(0)}
            className="focus:outline-none transition-transform hover:scale-110"
          >
            <FiStar
              size={28}
              className={`${
                star <= (reviewHover || reviewRating) 
                  ? 'fill-yellow-400 text-yellow-400' 
                  : 'text-neutral-300'
              } transition-colors`}
            />
          </button>
        ))}
        <span className="ml-2 text-sm text-neutral-500">
          {reviewRating > 0 ? `${reviewRating} / 5` : 'Select rating'}
        </span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fdf6f0]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#b5836a] mx-auto"></div>
          <p className="mt-4 text-neutral-600">Loading product...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fdf6f0] px-4">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">😕</div>
          <h2 className="text-2xl font-semibold text-neutral-800 mb-2">
            {error || 'Product not found'}
          </h2>
          <p className="text-neutral-500 mb-6">
            The product you're looking for doesn't exist or has been removed.
          </p>
          <Link
            href="/customer/products"
            className="inline-block px-6 py-3 bg-[#b5836a] text-white rounded-lg hover:bg-[#a06d56] transition"
          >
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  const isOutOfStock = isVariantOutOfStock();
  const price = getCurrentPrice();
  const totalPrice = price * quantity;

  return (
    <div className="min-h-screen bg-[#fdf6f0] py-8 px-4">
      <div className="container mx-auto max-w-6xl">
        
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-neutral-500 mb-6">
          <Link href="/customer" className="hover:text-[#b5836a]">Home</Link>
          <span>/</span>
          <Link href="/customer/products" className="hover:text-[#b5836a]">Products</Link>
          <span>/</span>
          <span className="text-neutral-800">{product.product_name}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          
          {/* Left - Product Images */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl overflow-hidden shadow-sm aspect-square flex items-center justify-center p-8">
              {selectedImage ? (
                <img
                  src={selectedImage}
                  alt={product.product_name}
                  className="max-h-full max-w-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://via.placeholder.com/500?text=No+Image';
                  }}
                />
              ) : (
                <span className="text-8xl">💄</span>
              )}
            </div>
            
            {/* Thumbnail Gallery */}
            {product.images && product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {product.images.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(img.image_url)}
                    className={`w-20 h-20 rounded-lg overflow-hidden border-2 flex-shrink-0 ${
                      selectedImage === img.image_url ? 'border-[#b5836a]' : 'border-transparent'
                    }`}
                  >
                    <img
                      src={img.image_url}
                      alt={`${product.product_name} - ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right - Product Info */}
          <div className="space-y-6">
            {/* Brand & Category */}
            <div className="flex items-center gap-3 flex-wrap">
              {product.brand_name && (
                <span className="text-sm text-[#b5836a] font-medium bg-[#b5836a]/10 px-3 py-1 rounded-full">
                  {product.brand_name}
                </span>
              )}
              {product.category_name && (
                <span className="text-sm text-neutral-500 bg-neutral-100 px-3 py-1 rounded-full">
                  {product.category_name}
                </span>
              )}
            </div>

            {/* Product Name */}
            <h1 className="text-2xl md:text-3xl font-serif text-neutral-900">
              {product.product_name}
            </h1>

            {/* Rating Summary */}
            {reviewSummary && reviewSummary.total > 0 ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  {renderStars(parseFloat(reviewSummary.average) || 0)}
                </div>
                <span className="text-sm font-medium text-neutral-900">
                  {reviewSummary.average}
                </span>
                <span className="text-sm text-neutral-500">
                  ({reviewSummary.total} reviews)
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-sm text-neutral-400">No reviews yet</span>
              </div>
            )}

            {/* Price */}
            <div className="flex items-center gap-4">
              <span className="text-3xl font-bold text-neutral-900">
                {formatPrice(price)}
              </span>
              {!isOutOfStock && (
                <span className="text-sm text-green-600 bg-green-50 px-3 py-1 rounded-full">
                  In Stock
                </span>
              )}
              {isOutOfStock && (
                <span className="text-sm text-red-600 bg-red-50 px-3 py-1 rounded-full">
                  Out of Stock
                </span>
              )}
            </div>

            {/* Variations Selector */}
            {hasVariations && (
              <div className="space-y-3">
                <label className="text-sm font-medium text-neutral-700 block">
                  Select Option:
                </label>
                <div className="flex flex-wrap gap-3">
                  {product.variations!.map((variant) => {
                    const isSelected = selectedVariant?.variant_id === variant.variant_id;
                    const isVariantOutOfStock = variant.quantity_in_stock <= 0;
                    const displayName = getVariationDisplay(variant);
                    const variantPrice = getVariantPrice(variant);
                    const priceDiff = variantPrice - price;
                    
                    return (
                      <button
                        key={variant.variant_id}
                        onClick={() => !isVariantOutOfStock && setSelectedVariant(variant)}
                        disabled={isVariantOutOfStock}
                        className={`
                          px-4 py-2 rounded-lg border-2 transition-all duration-200
                          ${isSelected 
                            ? 'border-[#b5836a] bg-[#b5836a]/10 text-[#b5836a]' 
                            : 'border-neutral-200 hover:border-[#b5836a]'
                          }
                          ${isVariantOutOfStock 
                            ? 'opacity-50 cursor-not-allowed line-through' 
                            : 'cursor-pointer'
                          }
                        `}
                      >
                        <div className="flex items-center gap-2">
                          <span>{displayName}</span>
                          {isSelected && (
                            <FiCheckCircle className="text-[#b5836a]" size={16} />
                          )}
                          {variantPrice > 0 && variantPrice !== price && (
                            <span className="text-xs font-medium text-[#b5836a]">
                              +{formatPrice(priceDiff)}
                            </span>
                          )}
                          {isVariantOutOfStock && (
                            <span className="text-xs text-red-500 ml-1">(Sold Out)</span>
                          )}
                          {!isVariantOutOfStock && variant.quantity_in_stock < 5 && (
                            <span className="text-xs text-orange-500 ml-1">
                              ({variant.quantity_in_stock} left)
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Description */}
            <div className="prose prose-sm max-w-none">
              <p className="text-neutral-600 leading-relaxed">
                {product.description || 'No description available for this product.'}
              </p>
            </div>

            {/* Quantity Selector */}
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-neutral-700">Quantity:</span>
              <div className="flex items-center border border-neutral-200 rounded-lg overflow-hidden">
                <button
                  onClick={() => handleQuantityChange(-1)}
                  disabled={quantity <= 1}
                  className="px-4 py-2 hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <FiMinus />
                </button>
                <span className="w-12 text-center font-medium">{quantity}</span>
                <button
                  onClick={() => handleQuantityChange(1)}
                  disabled={isOutOfStock || quantity >= getAvailableStock()}
                  className="px-4 py-2 hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <FiPlus />
                </button>
              </div>
              <span className="text-sm text-neutral-500">
                {isOutOfStock ? 'Out of Stock' : `${getAvailableStock()} available`}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock || addingToCart}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-[#b5836a] text-white rounded-full hover:bg-[#a06d56] transition disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {addingToCart ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                    Adding...
                  </>
                ) : isOutOfStock ? (
                  'Out of Stock'
                ) : (
                  <>
                    <FiShoppingCart />
                    Add to Cart - {formatPrice(totalPrice)}
                  </>
                )}
              </button>
              
              {/* Wishlist Button */}
              <button
                onClick={toggleWishlist}
                disabled={wishlistLoading}
                className={`px-6 py-3 border-2 rounded-full transition flex items-center justify-center gap-2 font-medium ${
                  isWishlisted 
                    ? 'bg-pink-50 border-pink-500 text-pink-600 hover:bg-pink-100' 
                    : 'border-neutral-200 hover:border-pink-500 hover:text-pink-600'
                } disabled:opacity-50`}
              >
                {wishlistLoading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-pink-500 border-t-transparent" />
                ) : (
                  <>
                    <FiHeart className={isWishlisted ? 'fill-pink-500 text-pink-500' : ''} />
                    {isWishlisted ? 'In Wishlist' : 'Wishlist'}
                  </>
                )}
              </button>

              <button
                className="px-6 py-3 border-2 border-neutral-200 rounded-full hover:border-[#b5836a] transition flex items-center justify-center gap-2"
                onClick={() => {
                  navigator.share?.({
                    title: product.product_name,
                    text: `Check out ${product.product_name}`,
                    url: window.location.href,
                  }).catch(() => {});
                }}
              >
                <FiShare2 />
              </button>
            </div>

            {/* Selected Variant Info */}
            {selectedVariant && (
              <div className="bg-[#f8f4f0] rounded-lg p-4 space-y-1">
                <p className="text-sm text-neutral-600">
                  <span className="font-medium">Selected:</span> {getVariationDisplay(selectedVariant)}
                </p>
                {selectedVariant.quantity_in_stock > 0 && (
                  <p className="text-sm text-green-600">
                    <FiCheckCircle className="inline mr-1" size={14} />
                    In Stock - {selectedVariant.quantity_in_stock} units available
                  </p>
                )}
              </div>
            )}

            {/* Shipping Info */}
            <div className="border-t border-neutral-200 pt-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex items-center gap-3 text-sm text-neutral-600">
                  <FiTruck className="text-[#b5836a]" />
                  <span>Free Shipping</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-neutral-600">
                  <FiRefreshCw className="text-[#b5836a]" />
                  <span>30-Day Returns</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-neutral-600">
                  <FiShield className="text-[#b5836a]" />
                  <span>Secure Checkout</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 text-neutral-500 hover:text-[#b5836a] transition text-sm"
            >
              <FiArrowLeft />
              Back to Products
            </button>
          </div>
        </div>

        {/* ============================================ */}
        {/* REVIEWS SECTION */}
        {/* ============================================ */}
        <div className="mt-12 border-t border-neutral-200 pt-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-serif text-neutral-900 flex items-center gap-2">
              <FiMessageSquare className="text-[#b5836a]" />
              Customer Reviews
              {reviewSummary && reviewSummary.total > 0 && (
                <span className="text-sm font-normal text-neutral-500 ml-2">
                  ({reviewSummary.total})
                </span>
              )}
            </h2>
            
            {/* Review Action Buttons */}
            {isAuthenticated && (
              <div className="flex gap-2">
                {userReview && !showReviewForm && (
                  <>
                    <button
                      onClick={startEditingReview}
                      className="px-4 py-2 text-sm border border-[#b5836a] text-[#b5836a] rounded-full hover:bg-[#b5836a]/10 transition"
                    >
                      <FiEdit2 className="inline mr-1" size={14} />
                      Edit Review
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="px-4 py-2 text-sm border border-red-300 text-red-600 rounded-full hover:bg-red-50 transition"
                    >
                      <FiTrash2 className="inline mr-1" size={14} />
                      Delete
                    </button>
                  </>
                )}
                {!userReview && (
                  <button
                    onClick={() => {
                      setShowReviewForm(true);
                      setEditingReview(false);
                      setReviewRating(0);
                      setReviewComment('');
                      setReviewError(null);
                    }}
                    className="px-4 py-2 text-sm bg-[#b5836a] text-white rounded-full hover:bg-[#a06d56] transition"
                  >
                    Write a Review
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Review Form */}
          {showReviewForm && (
            <div className="bg-white rounded-xl p-6 shadow-sm mb-8 border border-neutral-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-neutral-800">
                  {editingReview ? 'Edit Your Review' : 'Write a Review'}
                </h3>
                <button
                  onClick={cancelReviewForm}
                  className="text-neutral-400 hover:text-neutral-600"
                >
                  <FiX size={20} />
                </button>
              </div>

              {/* Rating Stars */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Rating *
                </label>
                {renderReviewStars()}
              </div>

              {/* Comment */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Comment
                </label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience with this product..."
                  rows={4}
                  className="w-full px-4 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#b5836a] focus:border-transparent resize-none"
                />
              </div>

              {/* Error & Success Messages */}
              {reviewError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-600 text-sm">
                  <FiAlertCircle />
                  {reviewError}
                </div>
              )}
              {reviewSuccess && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-green-600 text-sm">
                  <FiCheckCircle />
                  {reviewSuccess}
                </div>
              )}

              {/* Submit & Cancel Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handleSubmitReview}
                  disabled={submittingReview || reviewRating === 0}
                  className="px-6 py-2 bg-[#b5836a] text-white rounded-lg hover:bg-[#a06d56] transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submittingReview ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent inline-block mr-2" />
                      Submitting...
                    </>
                  ) : (
                    editingReview ? 'Update Review' : 'Submit Review'
                  )}
                </button>
                <button
                  onClick={cancelReviewForm}
                  className="px-6 py-2 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Delete Confirmation Modal */}
          {showDeleteConfirm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl max-w-md w-full p-6">
                <h3 className="text-lg font-semibold text-neutral-800 mb-2">
                  Delete Review
                </h3>
                <p className="text-neutral-600 mb-6">
                  Are you sure you want to delete your review? This action cannot be undone.
                </p>
                <div className="flex gap-3 justify-end">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="px-4 py-2 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteReview}
                    disabled={deletingReview}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50"
                  >
                    {deletingReview ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent inline-block mr-2" />
                        Deleting...
                      </>
                    ) : (
                      'Delete Review'
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Reviews List */}
          {reviewsLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#b5836a]" />
            </div>
          ) : reviews.length > 0 ? (
            <div className="space-y-4">
              {reviews.map((review) => (
                <div key={review.review_id} className="bg-white rounded-xl p-5 shadow-sm border border-neutral-100">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        {renderStars(review.rating)}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-neutral-500">
                        <span className="font-medium text-neutral-700">
                          {review.customer_name || review.username || 'Anonymous'}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <FiClock size={12} />
                          {formatDate(review.review_date)}
                        </span>
                      </div>
                    </div>
                    {userReview && userReview.review_id === review.review_id && (
                      <span className="text-xs bg-[#b5836a]/10 text-[#b5836a] px-2 py-0.5 rounded-full">
                        Your Review
                      </span>
                    )}
                  </div>
                  {review.comment && (
                    <p className="mt-2 text-neutral-600 text-sm leading-relaxed">
                      {review.comment}
                    </p>
                  )}
                </div>
              ))}

              {/* Pagination */}
              {totalReviewPages > 1 && (
                <div className="flex justify-center gap-2 mt-6">
                  <button
                    onClick={() => {
                      if (reviewPage > 1) {
                        setReviewPage(reviewPage - 1);
                        fetchReviews(reviewPage - 1);
                      }
                    }}
                    disabled={reviewPage <= 1}
                    className="px-4 py-2 border border-neutral-200 rounded-lg hover:bg-neutral-50 transition disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    Previous
                  </button>
                  <span className="px-4 py-2 text-sm text-neutral-600">
                    Page {reviewPage} of {totalReviewPages}
                  </span>
                  <button
                    onClick={() => {
                      if (reviewPage < totalReviewPages) {
                        setReviewPage(reviewPage + 1);
                        fetchReviews(reviewPage + 1);
                      }
                    }}
                    disabled={reviewPage >= totalReviewPages}
                    className="px-4 py-2 border border-neutral-200 rounded-lg hover:bg-neutral-50 transition disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 bg-white rounded-xl border border-neutral-100">
              <div className="text-4xl mb-3">📝</div>
              <p className="text-neutral-500">No reviews yet for this product.</p>
              {isAuthenticated && !userReview && (
                <button
                  onClick={() => {
                    setShowReviewForm(true);
                    setEditingReview(false);
                    setReviewRating(0);
                    setReviewComment('');
                    setReviewError(null);
                  }}
                  className="mt-3 text-[#b5836a] hover:underline text-sm"
                >
                  Be the first to review!
                </button>
              )}
              {!isAuthenticated && (
                <Link
                  href="/customer/login"
                  className="mt-3 inline-block text-[#b5836a] hover:underline text-sm"
                >
                  Login to write a review
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
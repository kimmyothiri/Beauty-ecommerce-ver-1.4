// app/customer/products/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { 
  FiArrowLeft, 
  FiGrid, 
  FiList, 
  FiStar, 
  FiHeart, 
  FiShoppingCart,
  FiX,
  FiFilter,
  FiChevronDown,
  FiChevronUp
} from 'react-icons/fi';
import { LuSparkles, LuScissors, LuGlassWater } from 'react-icons/lu';
import { GiLipstick, GiSparkles } from 'react-icons/gi';
import { useAuth } from '@/app/context/AuthContext';
import { useCart } from '@/components/layout/CartProvider';

// Category icons mapping
const categoryIcons: Record<string, React.ReactNode> = {
  'Makeup': <GiLipstick size={24} className="text-[#cba084]" />,
  'Skincare': <LuSparkles size={22} className="text-[#a6bca2]" />,
  'Haircare': <LuScissors size={22} className="text-[#bfa4a4]" />,
  'Beauty Tools': <GiSparkles size={22} className="text-[#e2b997]" />,
  'Fragrance': <LuGlassWater size={22} className="text-[#cca4bf]" />,
};

interface Product {
  product_id: number;
  product_name: string;
  price: number;
  brand_id: number;
  brand_name?: string;
  image_url: string;
  rating: number;
  review_count: number;
  discount_percentage: number;
  category_name?: string;
  category_id?: number;
  description?: string;
  categories?: any[];
  [key: string]: any;
}

interface Brand {
  brand_id: number;
  brand_name: string;
  product_count?: number;
}

interface Category {
  id: string;
  name: string;
  icon: React.ReactNode;
  count?: number;
}

interface FilterState {
  category: string;
  brands: number[];
}

export default function ProductsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { refreshCartCount } = useCart();
  
  const categoryParam = searchParams.get('category');
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [brandMap, setBrandMap] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [addingToCart, setAddingToCart] = useState<number | null>(null);
  const [wishlistLoading, setWishlistLoading] = useState<number | null>(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  
  // ✅ NEW: Brand dropdown state
  const [isBrandDropdownOpen, setIsBrandDropdownOpen] = useState(false);
  
  // Filter states
  const [filters, setFilters] = useState<FilterState>({
    category: categoryParam || '',
    brands: []
  });

  // Initial load
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }
    
    if (isAuthenticated) {
      fetchCategories();
      fetchBrands();
      fetchWishlist();
    }
  }, [isAuthenticated, authLoading]);

  // Fetch products when filters change
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      fetchAllProducts();
    }
  }, [filters.category, filters.brands, isAuthenticated, authLoading]);

  // Apply sorting when products or sort changes
  useEffect(() => {
    if (allProducts.length > 0) {
      applySorting();
    }
  }, [allProducts, sortBy]);

  const fetchCategories = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/customer/categories');
      if (res.ok) {
        const data = await res.json();
        const mappedCategories = data.map((cat: any) => ({
          id: String(cat.category_id || cat.id),
          name: cat.category_name || cat.name,
          icon: categoryIcons[cat.category_name || cat.name] || <GiSparkles size={20} className="text-[#e2b997]" />,
          count: 0,
        }));
        setCategories(mappedCategories);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchBrands = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/customer/brands');
      if (res.ok) {
        const data = await res.json();
        console.log('📦 Brands data:', data);
        
        let brandList = [];
        if (Array.isArray(data)) {
          brandList = data;
        } else if (data.data && Array.isArray(data.data)) {
          brandList = data.data;
        }
        
        setBrands(brandList);
        
        const map: Record<number, string> = {};
        brandList.forEach((brand: any) => {
          const id = brand.brand_id || brand.id;
          const name = brand.brand_name || brand.name || 'Unknown';
          if (id) {
            map[id] = name;
          }
        });
        setBrandMap(map);
        console.log('✅ Brand map:', map);
      } else {
        console.error('Failed to fetch brands');
      }
    } catch (error) {
      console.error('Error fetching brands:', error);
    }
  };

  const fetchWishlist = async () => {
    const token = localStorage.getItem('customerToken');
    if (!token) return;

    try {
      const res = await fetch('http://localhost:5000/api/customer/wishlist', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        let wishlistArray = [];
        if (Array.isArray(data)) {
          wishlistArray = data;
        } else if (data.data && Array.isArray(data.data)) {
          wishlistArray = data.data;
        } else if (data.wishlist && Array.isArray(data.wishlist)) {
          wishlistArray = data.wishlist;
        }
        const ids = wishlistArray.map((item: any) => item.product_id).filter(Boolean);
        setWishlistIds(ids);
      }
    } catch (error) {
      console.error('Error fetching wishlist:', error);
    }
  };

  const fetchAllProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('limit', '1000');
      
      // Pass category filter to backend
      if (filters.category) {
        params.append('category', filters.category);
      }
      
      // Pass brand filter to backend
      if (filters.brands && filters.brands.length > 0) {
        params.append('brand', filters.brands.join(','));
      }

      const url = `http://localhost:5000/api/customer/products?${params.toString()}`;
      console.log('📡 Fetching products from:', url);
      
      const res = await fetch(url);
      console.log('📡 Response status:', res.status);
      
      if (res.ok) {
        const data = await res.json();
        console.log(`📦 Found ${data.length} products`);
        
        const processedData = data.map((product: any) => {
          if (!product.brand_name && product.brand_id && brandMap[product.brand_id]) {
            product.brand_name = brandMap[product.brand_id];
          }
          product.price = Number(product.price) || 0;
          return product;
        });
        
        setAllProducts(processedData);
        setFilteredProducts(processedData);
      } else {
        console.error('❌ Failed to fetch products:', res.status);
        setAllProducts([]);
        setFilteredProducts([]);
      }
    } catch (error) {
      console.error('❌ Error fetching products:', error);
      setAllProducts([]);
      setFilteredProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const applySorting = () => {
    const sorted = sortProducts([...allProducts], sortBy);
    setFilteredProducts(sorted);
  };

  const sortProducts = (products: Product[], sort: string) => {
    const sorted = [...products];
    switch (sort) {
      case 'newest':
        return sorted;
      case 'price_low':
        return sorted.sort((a, b) => {
          const priceA = a.price * (1 - (a.discount_percentage || 0) / 100);
          const priceB = b.price * (1 - (b.discount_percentage || 0) / 100);
          return priceA - priceB;
        });
      case 'price_high':
        return sorted.sort((a, b) => {
          const priceA = a.price * (1 - (a.discount_percentage || 0) / 100);
          const priceB = b.price * (1 - (b.discount_percentage || 0) / 100);
          return priceB - priceA;
        });
      case 'popular':
        return sorted.sort((a, b) => (b.review_count || 0) - (a.review_count || 0));
      case 'rating':
        return sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      default:
        return sorted;
    }
  };

  const handleBrandToggle = (brandId: number) => {
    setFilters(prev => {
      const currentBrands = prev.brands || [];
      let newBrands;
      if (currentBrands.includes(brandId)) {
        newBrands = currentBrands.filter(id => id !== brandId);
      } else {
        newBrands = [...currentBrands, brandId];
      }
      return { ...prev, brands: newBrands };
    });
  };

  const isBrandSelected = (brandId: number) => {
    return filters.brands.includes(brandId);
  };

  const toggleWishlist = async (product: Product, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!isAuthenticated) {
      alert('Please login to add to wishlist');
      router.push('/customer/login');
      return;
    }

    const token = localStorage.getItem('customerToken');
    if (!token) return;

    const productId = product.product_id;
    const isInWishlist = wishlistIds.includes(productId);

    setWishlistLoading(productId);

    try {
      const variantRes = await fetch(`http://localhost:5000/api/customer/products/${productId}`);
      const variantData = await variantRes.json();
      const productData = variantData.product || variantData.data || variantData;
      const variantId = productData.variations?.[0]?.variant_id;

      if (!variantId) {
        alert('No variant available for this product');
        setWishlistLoading(null);
        return;
      }

      if (isInWishlist) {
        const res = await fetch(`http://localhost:5000/api/customer/wishlist/${variantId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.ok) {
          setWishlistIds(prev => prev.filter(id => id !== productId));
          window.dispatchEvent(new Event('wishlistUpdated'));
        }
      } else {
        const res = await fetch(`http://localhost:5000/api/customer/wishlist/add`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ product_id: productId })
        });

        if (res.ok) {
          setWishlistIds(prev => [...prev, productId]);
          window.dispatchEvent(new Event('wishlistUpdated'));
        }
      }
    } catch (error) {
      console.error('Error toggling wishlist:', error);
      alert('Failed to update wishlist');
    } finally {
      setWishlistLoading(null);
    }
  };

  const handleAddToCart = async (product: Product, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!isAuthenticated) {
      alert('Please login to add items to cart');
      router.push('/customer/login');
      return;
    }

    const token = localStorage.getItem('customerToken');
    if (!token) return;

    setAddingToCart(product.product_id);
    try {
      const variantRes = await fetch(`http://localhost:5000/api/customer/products/${product.product_id}`);
      const variantData = await variantRes.json();
      const productData = variantData.product || variantData.data || variantData;
      const variantId = productData.variations?.[0]?.variant_id;

      const payload: any = { product_id: product.product_id, quantity: 1 };
      if (variantId) {
        payload.variant_id = variantId;
      }

      const res = await fetch('http://localhost:5000/api/customer/cart/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        alert('✅ Added to cart!');
        await refreshCartCount();
        window.dispatchEvent(new Event('cartUpdated'));
      } else {
        const error = await res.json();
        alert(error.message || 'Failed to add to cart');
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      alert('Failed to add to cart');
    } finally {
      setAddingToCart(null);
    }
  };

  const clearFilters = () => {
    setFilters({
      category: '',
      brands: []
    });
    setSortBy('newest');
    setShowMobileFilters(false);
    setIsBrandDropdownOpen(false);
  };

  const handleCategoryClick = (categoryName: string) => {
    const newCategory = categoryName === filters.category ? '' : categoryName;
    setFilters(prev => ({ ...prev, category: newCategory }));
  };

  const getCategoryDisplay = () => {
    if (filters.category) return filters.category;
    return 'All Products';
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.category) count++;
    if (filters.brands && filters.brands.length > 0) count += filters.brands.length;
    return count;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('my-MM', {
      style: 'currency',
      currency: 'MMK',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount).replace('MMK', 'MMK');
  };

  // ✅ Toggle brand dropdown
  const toggleBrandDropdown = () => {
    setIsBrandDropdownOpen(!isBrandDropdownOpen);
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#fdf6f0]">
        <div className="relative flex items-center justify-center">
          <div className="animate-spin rounded-full h-14 w-14 border-2 border-[#b5836a]/30 border-t-[#b5836a]"></div>
          <LuSparkles className="absolute text-[#b5836a] animate-pulse" size={20} />
        </div>
        <p className="mt-4 text-sm font-medium tracking-wide text-neutral-500 uppercase">Loading products...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#fdf6f0] py-12 px-4 sm:px-6 lg:px-8 transition-all duration-300">
      <div className="container mx-auto max-w-7xl">
        {/* Back Button */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="group flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 hover:text-[#b5836a] transition-colors duration-200"
          >
            <FiArrowLeft className="transform group-hover:-translate-x-1 transition-transform" size={16} />
            Back
          </button>
        </div>

        {/* Category Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-neutral-200/60 pb-6 mb-10 gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white rounded-2xl shadow-sm border border-neutral-100 text-[#b5836a]">
              {filters.category ? (
                categoryIcons[filters.category] || <GiSparkles size={32} />
              ) : (
                <GiSparkles size={32} />
              )}
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-serif text-neutral-900 tracking-tight">
                {getCategoryDisplay()}
              </h1>
              <p className="text-neutral-500 text-sm mt-1 font-light">
                {filteredProducts.length} premium selections found
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar Filters - Desktop */}
          <div className="lg:w-64 flex-shrink-0 hidden lg:block">
            <div className="bg-white rounded-2xl shadow-sm border border-neutral-100 p-5 sticky top-6">
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-neutral-100">
                <h3 className="font-semibold text-sm uppercase tracking-wider text-neutral-800">Filter by</h3>
                <button
                  onClick={clearFilters}
                  className="text-xs font-medium text-[#b5836a] hover:text-[#a06d56] transition"
                >
                  Clear All
                </button>
              </div>

              {/* Category Filter */}
              <div className="mb-6">
                <h4 className="font-semibold text-xs uppercase tracking-wider text-neutral-400 mb-3">Category</h4>
                <div className="space-y-1 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                  <button
                    onClick={() => handleCategoryClick('')}
                    className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition duration-200 ${
                      !filters.category 
                        ? 'bg-[#b5836a] text-white shadow-sm' 
                        : 'hover:bg-neutral-50 text-neutral-600'
                    }`}
                  >
                    <span>All Products</span>
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => handleCategoryClick(cat.name)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition duration-200 flex items-center justify-between ${
                        filters.category === cat.name 
                          ? 'bg-[#b5836a] text-white shadow-sm' 
                          : 'hover:bg-neutral-50 text-neutral-600'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className={filters.category === cat.name ? 'text-white' : 'text-neutral-400'}>
                          {cat.icon}
                        </span>
                        {cat.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Brand Filter with Dropdown */}
              <div className="mb-2">
                <button
                  onClick={toggleBrandDropdown}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold text-neutral-700 bg-neutral-50/60 hover:bg-neutral-50 border border-neutral-100 transition duration-200"
                >
                  <span className="text-xs uppercase tracking-wider text-neutral-500">Brands</span>
                  <div className="flex items-center gap-2">
                    {filters.brands.length > 0 && (
                      <span className="text-[10px] font-bold bg-[#b5836a] text-white px-2 py-0.5 rounded-full">
                        {filters.brands.length}
                      </span>
                    )}
                    {isBrandDropdownOpen ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
                  </div>
                </button>
                
                {/* Dropdown content */}
                {isBrandDropdownOpen && (
                  <div className="mt-3 space-y-1.5 max-h-56 overflow-y-auto border-t border-neutral-100 pt-3 pr-1 custom-scrollbar">
                    {brands && brands.length > 0 ? (
                      brands.map((brand) => {
                        const brandId = brand.brand_id;
                        const brandName = brand.brand_name || 'Unknown';
                        const isChecked = isBrandSelected(brandId);
                        
                        return (
                          <label
                            key={brandId}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition cursor-pointer duration-150 ${
                              isChecked 
                                ? 'bg-[#b5836a]/10 text-[#b5836a]' 
                                : 'hover:bg-neutral-50 text-neutral-600'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleBrandToggle(brandId)}
                              className="w-4 h-4 rounded border-neutral-300 text-[#b5836a] focus:ring-[#b5836a] cursor-pointer"
                            />
                            <span className="flex-1 line-clamp-1">{brandName}</span>
                            {brand.product_count !== undefined && brand.product_count > 0 && (
                              <span className="text-xs text-neutral-400 font-light">({brand.product_count})</span>
                            )}
                          </label>
                        );
                      })
                    ) : (
                      <p className="text-xs text-neutral-400 px-3 py-2 italic">No brands available</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            {/* Controls Bar */}
            <div className="bg-white rounded-2xl shadow-sm border border-neutral-100 p-4 mb-6 flex flex-col gap-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  {/* Mobile Filter Toggle */}
                  <button
                    onClick={() => setShowMobileFilters(true)}
                    className="lg:hidden flex items-center gap-2 px-4 py-2 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200/60 rounded-xl text-sm font-medium text-neutral-700 transition relative"
                  >
                    <FiFilter size={16} />
                    Filters
                    {getActiveFiltersCount() > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#b5836a] text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm">
                        {getActiveFiltersCount()}
                      </span>
                    )}
                  </button>

                  {/* Sort Selection */}
                  <div className="relative">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="appearance-none pl-4 pr-10 py-2 border border-neutral-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#b5836a]/20 focus:border-[#b5836a] outline-none bg-neutral-50/40 text-neutral-700 min-w-[160px] cursor-pointer transition duration-200"
                    >
                      <option value="newest">Newest Arrivals</option>
                      <option value="price_low">Price: Low to High</option>
                      <option value="price_high">Price: High to Low</option>
                      <option value="popular">Most Popular</option>
                      <option value="rating">Top Rated</option>
                    </select>
                    <FiChevronDown size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                  </div>
                </div>

                {/* View Toggles */}
                <div className="flex items-center gap-1.5 bg-neutral-100/80 p-1 rounded-xl border border-neutral-200/40">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 rounded-lg transition-all duration-200 ${
                      viewMode === 'grid' 
                        ? 'bg-white text-[#b5836a] shadow-sm' 
                        : 'text-neutral-400 hover:text-neutral-600'
                    }`}
                    title="Grid View"
                  >
                    <FiGrid size={16} />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded-lg transition-all duration-200 ${
                      viewMode === 'list' 
                        ? 'bg-white text-[#b5836a] shadow-sm' 
                        : 'text-neutral-400 hover:text-neutral-600'
                    }`}
                    title="List View"
                  >
                    <FiList size={16} />
                  </button>
                </div>
              </div>

              {/* Active Filters Display */}
              {getActiveFiltersCount() > 0 && (
                <div className="flex flex-wrap gap-2 pt-3 border-t border-neutral-100">
                  {filters.category && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#b5836a]/10 text-[#b5836a] font-medium rounded-full text-xs">
                      Category: {filters.category}
                      <button onClick={() => setFilters(prev => ({ ...prev, category: '' }))} className="hover:text-neutral-700 transition">
                        <FiX size={12} />
                      </button>
                    </span>
                  )}
                  {filters.brands && filters.brands.map((brandId) => {
                    const brandName = brandMap[brandId] || `Brand ${brandId}`;
                    return (
                      <span key={brandId} className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#b5836a]/10 text-[#b5836a] font-medium rounded-full text-xs">
                        {brandName}
                        <button onClick={() => handleBrandToggle(brandId)} className="hover:text-neutral-700 transition">
                          <FiX size={12} />
                        </button>
                      </span>
                    );
                  })}
                  <button
                    onClick={clearFilters}
                    className="text-xs font-semibold uppercase tracking-wider text-[#b5836a] hover:text-[#a06d56] transition ml-auto self-center"
                  >
                    Reset Filters
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Filter Modal */}
            {showMobileFilters && (
              <div className="lg:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end justify-center">
                <div className="bg-white w-full max-h-[85vh] rounded-t-3xl overflow-auto p-6 animate-[slideUp_0.3s_ease-out] shadow-xl border-t border-neutral-100">
                  <div className="flex items-center justify-between mb-6 sticky top-0 bg-white pt-1 pb-4 border-b border-neutral-100 z-10">
                    <h3 className="font-serif text-xl text-neutral-900">Filters</h3>
                    <div className="flex items-center gap-4">
                      <button
                        onClick={clearFilters}
                        className="text-xs font-medium text-[#b5836a] hover:underline"
                      >
                        Clear All
                      </button>
                      <button
                        onClick={() => setShowMobileFilters(false)}
                        className="p-2 hover:bg-neutral-50 rounded-full border border-neutral-100 transition"
                      >
                        <FiX size={18} />
                      </button>
                    </div>
                  </div>
                  
                  <div className="space-y-6 pb-24">
                    {/* Category Selection (Mobile) */}
                    <div>
                      <h4 className="font-semibold text-xs uppercase tracking-wider text-neutral-400 mb-3">Category</h4>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleCategoryClick('')}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                            !filters.category ? 'bg-[#b5836a] text-white shadow-sm' : 'bg-neutral-50 text-neutral-600 border border-neutral-100'
                          }`}
                        >
                          All Products
                        </button>
                        {categories.map((cat) => (
                          <button
                            key={cat.id}
                            onClick={() => handleCategoryClick(cat.name)}
                            className={`px-4 py-2 rounded-full text-sm font-medium transition flex items-center gap-2 ${
                              filters.category === cat.name ? 'bg-[#b5836a] text-white shadow-sm' : 'bg-neutral-50 text-neutral-600 border border-neutral-100'
                            }`}
                          >
                            <span>{cat.icon}</span>
                            <span>{cat.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Brand Filter (Mobile) */}
                    <div>
                      <h4 className="font-semibold text-xs uppercase tracking-wider text-neutral-400 mb-3">Brands</h4>
                      <div className="space-y-1.5 max-h-60 overflow-y-auto border border-neutral-100 rounded-2xl p-3 bg-neutral-50/40">
                        {brands && brands.length > 0 ? (
                          brands.map((brand) => {
                            const brandId = brand.brand_id;
                            const brandName = brand.brand_name || 'Unknown';
                            const isChecked = isBrandSelected(brandId);
                            
                            return (
                              <label
                                key={brandId}
                                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                                  isChecked 
                                    ? 'bg-[#b5836a]/10 text-[#b5836a]' 
                                    : 'hover:bg-neutral-50 text-neutral-600'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleBrandToggle(brandId)}
                                  className="w-4 h-4 rounded border-neutral-300 text-[#b5836a] focus:ring-[#b5836a] cursor-pointer"
                                />
                                <span className="flex-1">{brandName}</span>
                              </label>
                            );
                          })
                        ) : (
                          <p className="text-xs text-neutral-400 p-2 italic">No brands available</p>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="absolute bottom-0 left-0 w-full p-4 bg-gradient-to-t from-white via-white to-transparent border-t border-neutral-50">
                    <button
                      onClick={() => setShowMobileFilters(false)}
                      className="w-full bg-[#b5836a] text-white py-3.5 rounded-xl font-semibold text-sm shadow-sm hover:bg-[#a06d56] transition"
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Products Canvas */}
            {filteredProducts.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-neutral-100 shadow-sm max-w-xl mx-auto px-6">
                <div className="w-16 h-16 bg-neutral-50 text-neutral-400 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">🛍️</div>
                <h3 className="text-xl font-serif text-neutral-900 mb-2">No Products Found</h3>
                <p className="text-neutral-400 text-sm max-w-xs mx-auto mb-6">Try refining your selection options or clearing parameters.</p>
                <button
                  onClick={clearFilters}
                  className="px-6 py-2.5 bg-[#b5836a] text-white text-xs font-semibold uppercase tracking-wider rounded-full hover:bg-[#a06d56] shadow-sm transition"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className={`grid ${
                viewMode === 'grid' 
                  ? 'grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4 lg:gap-6' 
                  : 'grid-cols-1 gap-4'
              }`}>
                {filteredProducts.map((product) => {
                  const productId = product.product_id;
                  const isWishlisted = wishlistIds.includes(productId);
                  const isWishlistLoading = wishlistLoading === productId;
                  const hasDiscount = (product.discount_percentage || 0) > 0;
                  const price = Number(product.price) || 0;
                  const discountPercent = Number(product.discount_percentage) || 0;
                  const currentPrice = hasDiscount ? price * (1 - discountPercent / 100) : price;
                  const isAdding = addingToCart === productId;
                  const productName = product.product_name || 'Product';
                  
                  const brandName = product.brand_name || 
                    (product.brand_id && brandMap[product.brand_id]) || 
                    'Unknown Brand';
                  
                  const imageUrl = product.image_url || 'https://via.placeholder.com/300';

                  return viewMode === 'grid' ? (
                    /* PREMIUM GRID MODEL VIEW */
                    <div 
                      key={productId} 
                      className="bg-white rounded-2xl overflow-hidden border border-neutral-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group relative"
                    >
                      <Link href={`/customer/products/${productId}`} className="absolute inset-0 z-0" />
                      
                      {/* Interactive Thumbnail Area */}
                      <div className="aspect-[4/5] bg-[#faf6f2] flex items-center justify-center p-6 relative overflow-hidden mix-blend-multiply z-10">
                        <img 
                          src={imageUrl}
                          alt={productName}
                          className="max-h-full max-w-full object-contain transform group-hover:scale-105 transition-transform duration-500 ease-out"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300';
                          }}
                        />
                        
                        {/* Wishlist Action Component */}
                        <button
                          onClick={(e) => toggleWishlist(product, e)}
                          disabled={isWishlistLoading}
                          className="absolute top-4 right-4 z-20 p-2.5 bg-white/90 backdrop-blur-sm hover:bg-white text-neutral-400 rounded-full shadow-sm border border-neutral-100 hover:border-pink-100 transition-all duration-200 disabled:opacity-50"
                        >
                          {isWishlistLoading ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-pink-500 border-t-transparent" />
                          ) : (
                            <FiHeart 
                              size={15} 
                              className={isWishlisted ? 'fill-pink-500 text-pink-500' : 'text-neutral-400 hover:text-pink-500 transition-colors'} 
                            />
                          )}
                        </button>
                        
                        {/* Discount Label Badge */}
                        {hasDiscount && (
                          <span className="absolute top-4 left-4 bg-red-500 text-white font-semibold text-[10px] tracking-wider uppercase px-2 py-0.5 rounded-md shadow-sm z-10">
                            -{discountPercent}% Off
                          </span>
                        )}
                      </div>

                      {/* Info & Metadata Summary */}
                      <div className="p-5 flex flex-col flex-grow border-t border-neutral-50/60 z-10 bg-white pointer-events-none">
                        <div className="flex-grow">
                          <p className="text-[10px] uppercase tracking-widest text-[#b5836a] font-bold">
                            {brandName}
                          </p>
                          <h3 className="font-medium text-neutral-800 text-sm mt-1 line-clamp-2 leading-snug">
                            {productName}
                          </h3>
                          
                          {/* Rating Row block */}
                          <div className="flex items-center gap-1.5 mt-2">
                            <div className="flex text-amber-400">
                              {[...Array(5)].map((_, i) => (
                                <FiStar key={i} size={11} className={i < Math.round(product.rating || 0) ? 'fill-current' : 'text-neutral-200'} />
                              ))}
                            </div>
                            <span className="text-[11px] text-neutral-400 font-medium">({product.review_count || 0})</span>
                          </div>
                        </div>
                        
                        {/* Interactive Price Row details */}
                        <div className="flex items-center justify-between mt-5 pt-3 border-t border-neutral-100/70 pointer-events-auto">
                          <span className="text-base font-semibold tracking-tight text-neutral-900">
                            {formatCurrency(currentPrice)}
                          </span>
                          <button 
                            onClick={(e) => handleAddToCart(product, e)}
                            disabled={isAdding}
                            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#b5836a] hover:bg-[#9a6a52] disabled:bg-neutral-300 text-white text-xs font-semibold rounded-xl transition-all duration-200 shadow-sm hover:shadow disabled:opacity-50"
                          >
                            {isAdding ? (
                              <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
                            ) : (
                              <>
                                <FiShoppingCart size={13} /> Add
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* PREMIUM LIST MODEL VIEW */
                    <div 
                      key={productId} 
                      className="bg-white rounded-2xl overflow-hidden border border-neutral-100 shadow-sm hover:shadow-lg transition-all duration-300 flex relative group"
                    >
                      <Link href={`/customer/products/${productId}`} className="absolute inset-0 z-0" />
                      
                      <div className="w-36 sm:w-48 aspect-square bg-[#faf6f2] flex items-center justify-center p-4 relative flex-shrink-0 mix-blend-multiply z-10">
                        <img 
                          src={imageUrl}
                          alt={productName}
                          className="max-h-full max-w-full object-contain transform group-hover:scale-103 transition-transform duration-500"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300';
                          }}
                        />
                        {hasDiscount && (
                          <span className="absolute top-3 left-3 bg-red-500 text-white font-semibold text-[9px] tracking-wider uppercase px-1.5 py-0.5 rounded z-10">
                            -{discountPercent}%
                          </span>
                        )}
                      </div>
                      
                      <div className="p-5 flex-1 flex flex-col justify-between z-10 bg-white pointer-events-none">
                        <div>
                          <p className="text-[10px] uppercase tracking-widest text-[#b5836a] font-bold">
                            {brandName}
                          </p>
                          <h3 className="font-medium text-neutral-800 text-base mt-1 line-clamp-1 leading-snug">
                            {productName}
                          </h3>
                          <div className="flex items-center gap-1.5 mt-1.5">
                            <div className="flex text-amber-400">
                              {[...Array(5)].map((_, i) => (
                                <FiStar key={i} size={12} className={i < Math.round(product.rating || 0) ? 'fill-current' : 'text-neutral-200'} />
                              ))}
                            </div>
                            <span className="text-[11px] text-neutral-400 font-medium">({product.review_count || 0})</span>
                          </div>
                          <div className="mt-4">
                            <span className="text-xl font-bold tracking-tight text-neutral-900">
                              {formatCurrency(currentPrice)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Interaction panel rules */}
                      <div className="p-5 flex flex-col gap-2.5 justify-center border-l border-neutral-50 z-10 bg-white min-w-[110px]">
                        <button
                          onClick={(e) => toggleWishlist(product, e)}
                          disabled={isWishlistLoading}
                          className="p-2.5 rounded-xl border border-neutral-100 hover:border-pink-100 text-neutral-400 hover:text-pink-500 hover:bg-pink-50/20 flex justify-center items-center transition duration-200 disabled:opacity-50"
                        >
                          {isWishlistLoading ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-pink-500 border-t-transparent" />
                          ) : (
                            <FiHeart 
                              size={16} 
                              className={isWishlisted ? 'fill-pink-500 text-pink-500' : ''} 
                            />
                          )}
                        </button>
                        <button 
                          onClick={(e) => handleAddToCart(product, e)}
                          disabled={isAdding}
                          className="bg-[#b5836a] hover:bg-[#9a6a52] text-white text-xs font-semibold py-2.5 px-4 rounded-xl transition duration-200 flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-sm whitespace-nowrap"
                        >
                          {isAdding ? (
                            <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
                          ) : (
                            <>
                              <FiShoppingCart size={13} /> Add
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
// app/customer/categories/[id]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  FiArrowLeft, 
  FiGrid, 
  FiList, 
  FiStar, 
  FiHeart, 
  FiShoppingCart,
  FiFilter
} from 'react-icons/fi';
import { LuSparkles, LuScissors, LuGlassWater } from 'react-icons/lu';
import { GiLipstick, GiSparkles } from 'react-icons/gi';
import { useAuth } from '@/app/context/AuthContext';

interface Product {
  id: string;
  name: string;
  price: number;
  brand: string;
  image_url: string;
  rating: number;
  review_count: number;
  discount_percentage: number;
  category_name?: string;
  description?: string;
}

interface Category {
  id: string;
  name: string;
  icon: React.ReactNode;
  description?: string;
  product_count?: number;
}

const categoryIcons: Record<string, React.ReactNode> = {
  'Makeup': <GiLipstick size={48} className="text-[#cba084]" />,
  'Skincare': <LuSparkles size={46} className="text-[#a6bca2]" />,
  'Haircare': <LuScissors size={44} className="text-[#bfa4a4]" />,
  'Beauty Tools': <GiSparkles size={46} className="text-[#e2b997]" />,
  'Fragrance': <LuGlassWater size={46} className="text-[#cca4bf]" />,
};

const categoryDescriptions: Record<string, string> = {
  'Makeup': 'Discover our premium makeup collection for a flawless look',
  'Skincare': 'Nourish your skin with our expert skincare products',
  'Haircare': 'Transform your hair with our professional haircare range',
  'Beauty Tools': 'Essential tools for your daily beauty routine',
  'Fragrance': 'Find your signature scent from our fragrance collection',
};

const getCategoryIcon = (name: string): React.ReactNode => {
  return categoryIcons[name] || <GiSparkles size={46} className="text-[#e2b997]" />;
};

export default function CategoryPage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  
  const categoryId = params.id as string;
  
  const [category, setCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [priceRange, setPriceRange] = useState<{ min: number; max: number }>({ min: 0, max: 1000 });
  const [showFilters, setShowFilters] = useState(false);
  const [brands, setBrands] = useState<{ id: string; name: string; count: number }[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<string>('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }
    
    if (isAuthenticated) {
      fetchCategoryData();
    }
  }, [categoryId, isAuthenticated, authLoading]);

  useEffect(() => {
    if (category) {
      fetchProducts();
    }
  }, [category, sortBy, selectedBrand, priceRange]);

  const fetchCategoryData = async () => {
    try {
      console.log('🔍 Fetching categories...');
      const res = await fetch('http://localhost:5000/api/customer/categories');
      if (res.ok) {
        const data = await res.json();
        console.log('📦 Categories:', data);
        
        const found = data.find((c: any) => String(c.category_id || c.id) === String(categoryId));
        console.log('🔍 Found category:', found);
        
        if (found) {
          const categoryName = found.category_name || found.name;
          setCategory({
            id: String(found.category_id || found.id),
            name: categoryName,
            icon: getCategoryIcon(categoryName),
            description: categoryDescriptions[categoryName] || `Explore our ${categoryName} collection`,
            product_count: found.product_count || 0,
          });
        } else {
          const categoryName = categoryId.charAt(0).toUpperCase() + categoryId.slice(1);
          setCategory({
            id: categoryId,
            name: categoryName,
            icon: getCategoryIcon(categoryName),
            description: categoryDescriptions[categoryName] || `Explore our ${categoryName} collection`,
          });
        }
      }
    } catch (error) {
      console.error('Error fetching category:', error);
      setCategory({
        id: categoryId,
        name: 'Category',
        icon: <GiSparkles size={46} className="text-[#e2b997]" />,
        description: 'Browse our collection',
      });
    }
  };

  const fetchProducts = async () => {
    if (!category) return;
    
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('category', category.name);
      params.append('limit', '100');

      const url = `http://localhost:5000/api/customer/products?${params.toString()}`;
      console.log('🔍 URL:', url);
      
      const res = await fetch(url);
      console.log('📡 Response status:', res.status);
      
      if (res.ok) {
        const data = await res.json();
        console.log('📦 Products:', data);
        setProducts(data);
        
        const brandMap = new Map<string, { id: string; name: string; count: number }>();
        data.forEach((p: any) => {
          const brandName = p.brand || p.brand_name || 'Unknown';
          if (!brandMap.has(brandName)) {
            brandMap.set(brandName, {
              id: brandName.toLowerCase().replace(/\s/g, '-'),
              name: brandName,
              count: 0,
            });
          }
          brandMap.get(brandName)!.count++;
        });
        setBrands(Array.from(brandMap.values()));
      } else {
        console.error('❌ Failed to fetch products:', res.status);
        setProducts([]);
      }
    } catch (error) {
      console.error('❌ Error fetching products:', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleWishlist = (productId: string) => {
    setWishlist(prev => 
      prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]
    );
  };

  const clearFilters = () => {
    setSelectedBrand('');
    setPriceRange({ min: 0, max: 1000 });
    setSortBy('newest');
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fdf6f0]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#b5836a] mx-auto"></div>
          <p className="mt-4 text-neutral-600">Loading products...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#fdf6f0] py-8 px-4">
      <div className="container mx-auto max-w-7xl">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-neutral-600 hover:text-[#b5836a] transition mb-6"
        >
          <FiArrowLeft />
          Back
        </button>

        {/* Category Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4">
            <div className="text-5xl">{category?.icon || <GiSparkles size={48} className="text-[#e2b997]" />}</div>
            <div>
              <h1 className="text-3xl md:text-4xl font-serif text-neutral-900">
                {category?.name || 'Category'}
              </h1>
              {category?.description && (
                <p className="text-neutral-500 text-sm mt-1 max-w-2xl">
                  {category.description}
                </p>
              )}
              <p className="text-neutral-400 text-sm mt-1">
                {products.length} products found
              </p>
            </div>
          </div>
        </div>

        {/* Products Grid */}
        {products.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl">
            <div className="text-6xl mb-4">🛍️</div>
            <h3 className="text-xl font-medium text-neutral-900 mb-2">No Products Found</h3>
            <p className="text-neutral-500">No products available in this category yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {products.map((product) => {
              const isWishlisted = wishlist.includes(product.id);
              const hasDiscount = (product.discount_percentage || 0) > 0;
              
              // ✅ FIXED: Ensure price is a number
              const price = Number(product.price) || 0;
              const discountPercent = Number(product.discount_percentage) || 0;
              const currentPrice = hasDiscount ? price * (1 - discountPercent / 100) : price;

              return (
                <div key={product.id} className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition">
                  <div className="relative aspect-square bg-[#f8f4f0] flex items-center justify-center p-4">
                    <img 
                      src={product.image_url || 'https://via.placeholder.com/300'} 
                      alt={product.name}
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition duration-300"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300';
                      }}
                    />
                    <button
                      onClick={() => toggleWishlist(product.id)}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-white/80 hover:bg-white transition"
                    >
                      <FiHeart className={isWishlisted ? 'fill-red-500 text-red-500' : ''} size={14} />
                    </button>
                    {hasDiscount && (
                      <span className="absolute top-2 left-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded">
                        -{discountPercent}%
                      </span>
                    )}
                  </div>

                  <div className="p-4">
                    <p className="text-xs text-neutral-500">{product.brand || 'Brand'}</p>
                    <h3 className="font-medium text-neutral-900 line-clamp-1">{product.name}</h3>
                    <div className="flex items-center gap-1 mt-1">
                      <div className="flex text-[#b5836a]">
                        {[...Array(5)].map((_, i) => (
                          <FiStar key={i} size={12} className={i < Math.round(product.rating || 0) ? 'fill-current' : ''} />
                        ))}
                      </div>
                      <span className="text-xs text-neutral-500">({product.review_count || 0})</span>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-lg font-bold text-neutral-900">
                        ${currentPrice.toFixed(2)}
                      </span>
                      <button className="bg-[#cda38b] hover:bg-[#b5836a] text-white text-xs font-medium px-3 py-1.5 rounded-full transition flex items-center gap-1">
                        <FiShoppingCart size={12} /> Add
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
// app/customer/categories/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  FiArrowLeft, 
  FiSearch, 
  FiGrid,
  FiHeart,
  FiShoppingCart
} from 'react-icons/fi';
import { LuSparkles, LuScissors, LuGlassWater } from 'react-icons/lu';
import { GiLipstick, GiSparkles } from 'react-icons/gi';
import { useAuth } from '@/app/context/AuthContext';

interface Category {
  id: string;
  name: string;
  starting_price: number;
  image_url: string;
  product_count?: number;
  description?: string;
}

export default function CategoriesPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [wishlist, setWishlist] = useState<string[]>([]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
      return;
    }
    
    if (isAuthenticated) {
      fetchCategories();
    }
  }, [isAuthenticated, authLoading]);

  const fetchCategories = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/customer/categories');
      if (res.ok) {
        const data = await res.json();
        // Map categories and get product counts
        const categoriesWithCounts = await Promise.all(
          data.map(async (cat: any) => {
            try {
              const countRes = await fetch(`http://localhost:5000/api/customer/products/count?category=${cat.category_name || cat.name}`);
              let count = 0;
              if (countRes.ok) {
                const countData = await countRes.json();
                count = countData.count || 0;
              }
              return {
                id: cat.category_id || cat.id,
                name: cat.category_name || cat.name,
                starting_price: cat.starting_price || 28,
                image_url: cat.image_url || '',
                product_count: count,
                description: getCategoryDescription(cat.category_name || cat.name),
              };
            } catch {
              return {
                id: cat.category_id || cat.id,
                name: cat.category_name || cat.name,
                starting_price: cat.starting_price || 28,
                image_url: cat.image_url || '',
                product_count: 0,
                description: getCategoryDescription(cat.category_name || cat.name),
              };
            }
          })
        );
        setCategories(categoriesWithCounts);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategories(getFallbackCategories());
    } finally {
      setLoading(false);
    }
  };

  const getCategoryDescription = (name: string): string => {
    const descriptions: Record<string, string> = {
      'Makeup': 'Discover our premium makeup collection for a flawless look',
      'Skincare': 'Nourish your skin with our expert skincare products',
      'Haircare': 'Transform your hair with our professional haircare range',
      'Beauty Tools': 'Essential tools for your daily beauty routine',
      'Fragrance': 'Find your signature scent from our fragrance collection',
      'Nails': 'Express yourself with our vibrant nail products',
    };
    return descriptions[name] || `Explore our ${name} collection`;
  };

  const getCategoryIcon = (name: string) => {
    const normalize = name.toLowerCase();
    if (normalize.includes('makeup')) return <GiLipstick size={48} className="text-[#cba084]" />;
    if (normalize.includes('fragrance')) return <LuGlassWater size={46} className="text-[#cca4bf]" />;
    if (normalize.includes('skin')) return <LuSparkles size={46} className="text-[#a6bca2]" />;
    if (normalize.includes('hair')) return <LuScissors size={44} className="text-[#bfa4a4]" />;
    return <GiSparkles size={46} className="text-[#e2b997]" />;
  };

  const getFallbackCategories = (): Category[] => {
    return [
      { id: '1', name: 'Makeup', starting_price: 28, image_url: '', product_count: 0, description: 'Discover our premium makeup collection' },
      { id: '2', name: 'Skincare', starting_price: 45, image_url: '', product_count: 0, description: 'Nourish your skin with our expert skincare products' },
      { id: '3', name: 'Haircare', starting_price: 25, image_url: '', product_count: 0, description: 'Transform your hair with our professional haircare range' },
      { id: '4', name: 'Beauty Tools', starting_price: 16, image_url: '', product_count: 0, description: 'Essential tools for your daily beauty routine' },
      { id: '5', name: 'Fragrance', starting_price: 35, image_url: '', product_count: 0, description: 'Find your signature scent from our fragrance collection' },
    ];
  };

  const toggleWishlist = (categoryId: string) => {
    setWishlist(prev => 
      prev.includes(categoryId) ? prev.filter(id => id !== categoryId) : [...prev, categoryId]
    );
  };

  const filteredCategories = categories.filter(cat =>
    cat.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fdf6f0]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#b5836a] mx-auto"></div>
          <p className="mt-4 text-neutral-600">Loading categories...</p>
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
        
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-white rounded-full transition"
          >
            <FiArrowLeft className="text-xl" />
          </button>
          <div>
            <h1 className="text-3xl md:text-4xl font-serif text-neutral-900">
              All Categories
            </h1>
            <p className="text-neutral-500 text-sm mt-1">
              {filteredCategories.length} categories available
            </p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-8">
          <div className="relative max-w-md">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              placeholder="Search categories..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white border border-neutral-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-[#b5836a] focus:border-transparent"
            />
          </div>
        </div>

        {/* Categories Grid */}
        {filteredCategories.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-medium text-neutral-900 mb-2">No Categories Found</h3>
            <p className="text-neutral-500">Try adjusting your search</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/customer/categories/${cat.id}`}
                className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
              >
                {/* Category Card */}
                <div className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="w-16 h-16 rounded-full bg-[#f8f4f0] flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      {getCategoryIcon(cat.name)}
                    </div>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        toggleWishlist(cat.id);
                      }}
                      className="p-2 rounded-full hover:bg-neutral-100 transition"
                    >
                      <FiHeart 
                        size={18} 
                        className={wishlist.includes(cat.id) ? 'fill-red-500 text-red-500' : 'text-neutral-400'} 
                      />
                    </button>
                  </div>

                  <div className="mt-4">
                    <h3 className="text-lg font-semibold text-neutral-900 group-hover:text-[#b5836a] transition-colors">
                      {cat.name}
                    </h3>
                    {cat.description && (
                      <p className="text-sm text-neutral-500 mt-1 line-clamp-2">
                        {cat.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-neutral-100">
                      <div>
                        <span className="text-sm text-neutral-400">Starting from</span>
                        <p className="text-lg font-bold text-neutral-900">
                          ${cat.starting_price}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-neutral-400">
                          {cat.product_count || 0} products
                        </span>
                        <span className="text-[#b5836a] text-sm font-medium group-hover:translate-x-1 transition-transform">
                          Browse →
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Color accent bar */}
                <div className="h-1 w-full bg-gradient-to-r from-[#b5836a] to-[#cda38b] opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
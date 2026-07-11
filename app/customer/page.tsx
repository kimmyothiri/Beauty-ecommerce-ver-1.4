'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FiStar, FiHeart, FiShoppingCart } from 'react-icons/fi';
import { LuSparkles, LuScissors, LuGlassWater } from 'react-icons/lu';
import { GiLipstick, GiSparkles } from 'react-icons/gi';
import { useAuth } from '@/app/context/AuthContext';
import { useCart } from '@/components/layout/CartProvider';
import DealsCarousel from '@/components/customer/DealsCarousel';

interface Product {
  id: string;
  brand: string;
  name: string;
  price: number;
  discount_percentage: number; 
  image_url: string;
  rating: number;
  review_count: number;
  units_sold: number;     
  is_new?: boolean;
}

interface Category {
  id: string;
  name: string;
  starting_price: number;
  image_url: string;
}

export default function CustomerHomePage() {
  const router = useRouter();
  const { user, isAuthenticated, loading } = useAuth();
  const { cartCount } = useCart();
  
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  useEffect(() => {
    if (!isAuthenticated) return;

    async function fetchDashboardData() {
      try {
        console.log('🔍 Fetching real best sellers from database...');
        const bestSellersRes = await fetch('http://localhost:5000/api/customer/bestsellers?limit=4');
        
        if (!bestSellersRes.ok) {
          console.error('❌ Best sellers API failed:', bestSellersRes.status);
          throw new Error(`API returned ${bestSellersRes.status}`);
        }
        
        const result = await bestSellersRes.json();
        console.log('📦 Real best sellers data:', result);
        
        const bestSellersData = result.data || result;
        
        const categoriesRes = await fetch('http://localhost:5000/api/customer/categories');
        let categoriesData = [];
        if (categoriesRes.ok) {
          categoriesData = await categoriesRes.json();
        }

        const mappedBestSellers = bestSellersData.map((p: any) => ({
          id: p.id || p.product_id,
          brand: p.brand || 'Brand',
          name: p.name || p.product_name || 'Product',
          price: parseFloat(p.price) || 0,
          discount_percentage: p.discount_percentage || 0,
          image_url: p.image_url || 'https://via.placeholder.com/400',
          rating: parseFloat(p.rating) || 4.5,
          review_count: parseInt(p.review_count) || 0,
          units_sold: parseInt(p.units_sold) || 0
        }));

        console.log('✅ Mapped best sellers:', mappedBestSellers);

        const mappedCategories = categoriesData.map((cat: any) => ({
          id: cat.category_id || cat.id,
          name: cat.category_name || cat.name,
          starting_price: cat.starting_price || 28,
          image_url: cat.image_url || ''
        }));

        setBestSellers(mappedBestSellers);
        setCategories(mappedCategories);

        if (mappedBestSellers.length === 0) {
          console.warn('⚠️ No best sellers found in database');
        }

      } catch (error) {
        console.error("❌ Error fetching real data:", error);
        setBestSellers(getFallbackProducts());
        setCategories(getFallbackCategories());
      } finally {
        setDataLoading(false);
      }
    }

    function getFallbackProducts(): Product[] {
      return [
        { id: 'p1', brand: 'Skin Essentials', name: 'Serum', price: 38.00, discount_percentage: 0, image_url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=400', rating: 4.8, review_count: 24, units_sold: 500 },
        { id: 'p2', brand: 'Glow Daily', name: 'Moisturizer', price: 56.00, discount_percentage: 15, image_url: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?q=80&w=400', rating: 4.5, review_count: 18, units_sold: 890 },
        { id: 'p3', brand: 'Pure Elixir', name: 'Face oil', price: 48.00, discount_percentage: 0, image_url: 'https://images.unsplash.com/photo-1608248597481-496100c8c836?q=80&w=400', rating: 4.9, review_count: 25, units_sold: 430 },
        { id: 'p4', brand: 'Radiant Eye', name: 'Eye Cream', price: 24.00, discount_percentage: 0, image_url: 'https://images.unsplash.com/photo-1617897903246-719242758050?q=80&w=400', rating: 4.7, review_count: 28, units_sold: 1200 }
      ];
    }

    function getFallbackCategories(): Category[] {
      return [
        { id: 'c1', name: 'Makeup', starting_price: 28, image_url: '' },
        { id: 'c2', name: 'Fragrance', starting_price: 28, image_url: '' },
        { id: 'c3', name: 'Skincare', starting_price: 28, image_url: '' },
        { id: 'c4', name: 'Haircare', starting_price: 28, image_url: '' },
        { id: 'c5', name: 'Beauty Tools', starting_price: 28, image_url: '' }
      ];
    }

    fetchDashboardData();
  }, [isAuthenticated]);

  const getCategoryIcon = (name: string) => {
    const normalize = name.toLowerCase();
    if (normalize.includes('makeup')) return <GiLipstick size={42} className="text-[#cba084]" />;
    if (normalize.includes('fragrance')) return <LuGlassWater size={40} className="text-[#cca4bf]" />;
    if (normalize.includes('skin')) return <LuSparkles size={40} className="text-[#a6bca2]" />;
    if (normalize.includes('hair')) return <LuScissors size={38} className="text-[#bfa4a4]" />;
    return <GiSparkles size={40} className="text-[#e2b997]" />;
  };

  const toggleWishlist = (productId: string) => {
    setWishlist(prev => 
      prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]
    );
  };

  if (loading || dataLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fdf6f0]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#b5836a]" />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-[#fdf6f0] text-neutral-800 font-sans">
      
      {/* Deals Carousel - REPLACES HERO SECTION */}
      <div className="container mx-auto px-6 md:px-16 max-w-7xl pt-6 pb-4">
        <DealsCarousel />
      </div>

      {/* Main content wrapper with systematic spacing from footer (pb-32) */}
      <div className="container mx-auto px-6 md:px-16 max-w-7xl pb-32 space-y-24">

        {/* Categories Section */}
        <div className="flex flex-col xl:flex-row items-start justify-between gap-8 pt-4">
          <div className="max-w-xs space-y-2 shrink-0 xl:pt-2">
            <h2 className="text-2xl md:text-3xl font-normal tracking-tight text-neutral-900">
              Need a Little Guidance?
            </h2>
            <p className="text-xs text-neutral-500 font-light leading-relaxed">
              Check out what's popular right now across curated cosmetic fields.
            </p>
            <div className="pt-3">
              <Link href="/customer/products" className="text-[11px] text-[#b5836a] uppercase font-bold tracking-wider hover:underline">
                VIEW ALL CATEGORIES &rarr;
              </Link>
            </div>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 w-full">
            {categories.slice(0, 5).map((cat) => (
              <Link 
                key={cat.id} 
                href={`/customer/products?category=${cat.name}`}
                className="group bg-white rounded-2xl border border-neutral-200/60 p-5 flex flex-col justify-between min-h-[160px] hover:shadow-md hover:border-neutral-300 transition duration-300"
              >
                <div>
                  <h3 className="text-sm font-semibold text-neutral-800 tracking-tight group-hover:text-[#b5836a] transition-colors">
                    {cat.name}
                  </h3>
                </div>

                <div className="w-full flex items-center justify-center mt-4 h-20 opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300">
                  {getCategoryIcon(cat.name)}
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Best Sellers Section */}
        <div className="space-y-6">
          <div className="flex justify-between items-end border-b border-neutral-200 pb-3">
            <h2 className="text-xl md:text-2xl font-serif text-neutral-900 tracking-tight">Best Sellers</h2>
            <Link href="/customer/products" className="text-xs text-[#b5836a] uppercase font-bold tracking-wider hover:underline">
              VIEW ALL PRODUCTS
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {bestSellers.length > 0 ? (
              bestSellers.map((product) => {
                const isWishlisted = wishlist.includes(product.id);
                const hasDiscount = product.discount_percentage > 0;
                const currentPrice = hasDiscount ? product.price * (1 - product.discount_percentage / 100) : product.price;

                return (
                  <div key={product.id} className="group relative bg-white rounded-xl border border-neutral-100 p-3 flex flex-col justify-between hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                    
                    {/* Clickable Product Link wraps visuals & details */}
                    <Link href={`/customer/products/${product.id}`} className="flex flex-col h-full cursor-pointer">
                      
                      {/* Image Area */}
                      <div className="relative aspect-square w-full bg-[#faf5f0] rounded-lg flex items-center justify-center p-4 mb-3 overflow-hidden">
                        
                        {/* Wishlist Button: e.preventDefault stops parent Link routing */}
                        <button 
                          onClick={(e) => {
                            e.preventDefault();
                            toggleWishlist(product.id);
                          }}
                          className="absolute top-2 right-2 z-20 p-2 rounded-full bg-white/80 text-neutral-700 hover:bg-white transition shadow-sm"
                        >
                          <FiHeart size={14} className={isWishlisted ? "fill-red-500 text-red-500" : ""} />
                        </button>
                        
                        {hasDiscount && (
                          <span className="absolute top-2 left-2 bg-[#b5836a] text-white text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-sm font-semibold z-10">
                            -{product.discount_percentage}%
                          </span>
                        )}

                        <img 
                          src={product.image_url} 
                          alt={product.name} 
                          className="max-h-full max-w-full object-contain mix-blend-multiply transition duration-300 group-hover:scale-105"
                        />
                      </div>

                      {/* Info Area */}
                      <div className="flex flex-col flex-grow px-1">
                        <span className="text-[11px] text-neutral-400 uppercase tracking-widest font-medium">
                          {product.brand}
                        </span>
                        
                        <div className="flex justify-between items-start gap-2 mt-0.5">
                          <h3 className="text-sm font-medium text-neutral-800 line-clamp-2 leading-tight group-hover:text-[#b5836a] transition-colors">
                            {product.name}
                          </h3>
                        </div>

                        {/* Ratings & Total Reviews */}
                        <div className="flex items-center gap-1.5 mt-1.5 text-[#b5836a]">
                          <div className="flex items-center">
                            {[...Array(5)].map((_, i) => (
                              <FiStar 
                                key={i}
                                size={11} 
                                className={i < Math.round(product.rating || 0) ? "fill-current" : "fill-none text-neutral-300"}
                              />
                            ))}
                          </div>
                          <span className="text-[10px] text-neutral-400 font-light">({product.review_count || 0})</span>
                        </div>
                      </div>

                      {/* Pricing block sits at the base of data info */}
                      <div className="mt-3 px-1 flex items-baseline gap-2">
                        <span className="text-base font-semibold text-neutral-900">
                          ${currentPrice.toFixed(0)}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-neutral-400 line-through font-light">
                            ${product.price.toFixed(0)}
                          </span>
                        )}
                      </div>
                    </Link>

                    {/* Action Button Area */}
                    <div className="mt-4">
                      <button 
                        onClick={(e) => {
                          e.preventDefault();
                          // Add your add-to-cart functionality here
                          console.log('Add to cart:', product.id);
                        }}
                        className="w-full bg-[#cda38b] hover:bg-[#b5836a] text-white text-xs font-medium py-2.5 px-3 rounded-xl transition duration-200 flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <FiShoppingCart size={13} /> Add to Cart
                      </button>
                    </div>

                  </div>
                );
              })
            ) : (
              <div className="col-span-4 text-center py-12 bg-white rounded-xl border border-neutral-100">
                <p className="text-neutral-500 font-medium">No best sellers found in database.</p>
                <p className="text-xs text-neutral-400 mt-1">Add products and complete orders to see best sellers.</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
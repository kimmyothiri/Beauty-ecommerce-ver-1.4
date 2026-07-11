// app/customer/wishlist/page.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatPrice } from '@/utils/currency';
import { FiHeart, FiShoppingCart, FiTrash2, FiArrowLeft } from 'react-icons/fi';

interface WishlistItem {
  product_id: number;
  product_name: string;
  price: number;
  brand_name: string;
  image_url: string;
  description?: string;
  variant_id?: number;
  added_at?: string;
}

export default function WishlistPage() {
  const router = useRouter();
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingToCart, setAddingToCart] = useState<number | null>(null);
  const [removingId, setRemovingId] = useState<number | null>(null);

  useEffect(() => {
    // Load from localStorage immediately
    const loadFromStorage = () => {
      try {
        const wishlistData = localStorage.getItem('customerWishlist');
        if (wishlistData) {
          const items = JSON.parse(wishlistData);
          if (Array.isArray(items) && items.length > 0) {
            console.log('📦 Loaded wishlist from localStorage:', items.length);
            setWishlist(items);
            localStorage.setItem('wishlistCount', String(items.length));
          }
        }
      } catch (error) {
        console.error('Error loading wishlist from storage:', error);
      }
    };
    
    loadFromStorage();
    fetchWishlist();
  }, []);

  const fetchWishlist = async () => {
    const token = localStorage.getItem('customerToken');
    if (!token) {
      router.push('/customer/login');
      return;
    }

    try {
      console.log('🔍 Fetching wishlist...');
      const res = await fetch('http://localhost:5000/api/customer/wishlist', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      console.log('📡 Response status:', res.status);
      
      if (!res.ok) {
        if (res.status === 401) {
          localStorage.removeItem('customerToken');
          localStorage.removeItem('customerUser');
          router.push('/customer/login');
          return;
        }
        throw new Error(`Failed to fetch wishlist: ${res.status}`);
      }
      
      const data = await res.json();
      console.log('📦 Wishlist data:', data);
      
      let wishlistArray = [];
      if (Array.isArray(data)) {
        wishlistArray = data;
      } else if (data.data && Array.isArray(data.data)) {
        wishlistArray = data.data;
      } else if (data.wishlist && Array.isArray(data.wishlist)) {
        wishlistArray = data.wishlist;
      } else {
        wishlistArray = [];
      }
      
      setWishlist(wishlistArray);
      
      // ✅ Save to localStorage
      localStorage.setItem('customerWishlist', JSON.stringify(wishlistArray));
      localStorage.setItem('wishlistCount', String(wishlistArray.length));
      
      // ✅ Update header count with custom event including count
      window.dispatchEvent(new CustomEvent('wishlistUpdated', { 
        detail: { count: wishlistArray.length } 
      }));
      console.log('📢 Dispatched wishlistUpdated event with count:', wishlistArray.length);
      
    } catch (error) {
      console.error('Error fetching wishlist:', error);
      setError(error instanceof Error ? error.message : 'Failed to load wishlist');
    } finally {
      setLoading(false);
    }
  };

  // ✅ Remove from wishlist
  const removeFromWishlist = async (variantId: number) => {
    const token = localStorage.getItem('customerToken');
    if (!token) return;

    setRemovingId(variantId);
    try {
      const res = await fetch(`http://localhost:5000/api/customer/wishlist/${variantId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        // ✅ Remove from UI
        const updatedWishlist = wishlist.filter((item) => item.variant_id !== variantId);
        setWishlist(updatedWishlist);
        
        // ✅ Update localStorage
        localStorage.setItem('customerWishlist', JSON.stringify(updatedWishlist));
        localStorage.setItem('wishlistCount', String(updatedWishlist.length));
        
        // ✅ Update header count with custom event
        window.dispatchEvent(new CustomEvent('wishlistUpdated', { 
          detail: { count: updatedWishlist.length } 
        }));
        // Also dispatch item removed event
        window.dispatchEvent(new Event('wishlistItemRemoved'));
        console.log('🗑️ Removed from wishlist, new count:', updatedWishlist.length);
      } else {
        const errorData = await res.json();
        alert(errorData.message || 'Failed to remove from wishlist');
      }
    } catch (error) {
      console.error('Error removing from wishlist:', error);
      alert('Failed to remove from wishlist');
    } finally {
      setRemovingId(null);
    }
  };

  // ✅ Add to cart
  const addToCart = async (productId: number, variantId?: number) => {
    const token = localStorage.getItem('customerToken');
    if (!token) {
      alert('Please login first');
      router.push('/customer/login');
      return;
    }

    setAddingToCart(productId);
    try {
      const payload: any = { product_id: productId, quantity: 1 };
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
      
      const data = await res.json();
      if (res.ok) {
        alert('✅ Added to cart!');
        // ✅ Remove from wishlist after adding to cart
        if (variantId) {
          const updatedWishlist = wishlist.filter((item) => item.variant_id !== variantId);
          setWishlist(updatedWishlist);
          localStorage.setItem('customerWishlist', JSON.stringify(updatedWishlist));
          localStorage.setItem('wishlistCount', String(updatedWishlist.length));
          window.dispatchEvent(new CustomEvent('wishlistUpdated', { 
            detail: { count: updatedWishlist.length } 
          }));
          window.dispatchEvent(new Event('wishlistItemRemoved'));
        }
        // ✅ Update cart count
        window.dispatchEvent(new Event('cartUpdated'));
      } else {
        alert(data.message || 'Failed to add to cart');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to add to cart');
    } finally {
      setAddingToCart(null);
    }
  };

  const handleRetry = () => {
    setError('');
    setLoading(true);
    fetchWishlist();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#fdf6f0] animate-fadeIn">
        <div className="relative flex items-center justify-center">
          <div className="animate-spin rounded-full h-14 w-14 border-2 border-[#b5836a]/30 border-t-[#b5836a]"></div>
          <FiHeart className="absolute text-[#b5836a] animate-pulse" size={20} />
        </div>
        <p className="mt-4 text-sm font-medium tracking-wide text-neutral-500 uppercase">Gathering your favorites...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fdf6f0] px-4">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-neutral-100 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">😕</div>
          <h2 className="text-xl font-semibold text-neutral-800 mb-2">Could Not Load Wishlist</h2>
          <p className="text-neutral-500 text-sm mb-6 leading-relaxed">{error}</p>
          <button 
            onClick={handleRetry}
            className="w-full py-3 bg-[#b5836a] text-white text-sm font-medium rounded-xl hover:bg-[#a06d56] shadow-sm transition duration-200"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fdf6f0] py-12 px-4 sm:px-6 lg:px-8 transition-all duration-300">
      <div className="container mx-auto max-w-6xl">
        
        {/* Navigation Row */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="group flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 hover:text-[#b5836a] transition-colors duration-200"
          >
            <FiArrowLeft className="transform group-hover:-translate-x-1 transition-transform" size={16} />
            Back
          </button>
        </div>

        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-neutral-200/60 pb-6 mb-10 gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-serif text-neutral-900 tracking-tight">My Wishlist</h1>
            <p className="text-neutral-500 text-sm mt-2 font-light">
              {wishlist.length > 0 
                ? `You have curated ${wishlist.length} item${wishlist.length > 1 ? 's' : ''}`
                : 'Your collection is currently empty'}
            </p>
          </div>
          <Link 
            href="/customer/products" 
            className="text-xs font-semibold uppercase tracking-wider text-[#b5836a] hover:text-[#a06d56] transition-colors border-b border-transparent hover:border-[#a06d56] self-start sm:self-auto"
          >
            Browse Products →
          </Link>
        </div>

        {/* Wishlist Grid & Content states */}
        {wishlist.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-neutral-100 shadow-sm max-w-2xl mx-auto px-6">
            <div className="w-20 h-20 bg-[#fdf6f0] text-[#b5836a] rounded-full flex items-center justify-center mx-auto mb-6 relative">
              <FiHeart size={32} className="stroke-[1.5]" />
            </div>
            <h2 className="text-2xl font-serif text-neutral-900 mb-2">Your collection is waiting</h2>
            <p className="text-neutral-400 text-sm max-w-sm mx-auto mb-8 leading-relaxed">
              Explore our boutique and save your favorite cosmetic essentials right here.
            </p>
            <Link 
              href="/customer/products" 
              className="inline-block px-8 py-3.5 bg-[#b5836a] text-white text-sm font-medium rounded-full hover:bg-[#a06d56] shadow-sm hover:shadow-md transition-all duration-300"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 lg:gap-8">
            {wishlist.map((item) => (
              <div
                key={item.variant_id || item.product_id}
                className="bg-white rounded-2xl overflow-hidden border border-neutral-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group"
              >
                {/* Product Image Wrapper */}
                <div className="aspect-[4/5] bg-[#faf6f2] flex items-center justify-center p-6 relative overflow-hidden mix-blend-multiply">
                  <Link href={`/customer/products/${item.product_id}`} className="w-full h-full flex items-center justify-center">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.product_name}
                        className="max-h-full max-w-full object-contain transform group-hover:scale-105 transition-transform duration-500 ease-out"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <span className="text-5xl filter grayscale group-hover:grayscale-0 transition-all duration-300">💄</span>
                    )}
                  </Link>
                  
                  {/* Premium Dismiss/Trash Button */}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (item.variant_id) {
                        removeFromWishlist(item.variant_id);
                      }
                    }}
                    disabled={removingId === item.variant_id}
                    className="absolute top-4 right-4 p-2.5 bg-white/90 backdrop-blur-sm hover:bg-white text-neutral-400 hover:text-red-500 rounded-full shadow-sm border border-neutral-100 hover:border-red-100 transition-all duration-200 disabled:opacity-50"
                    title="Remove from wishlist"
                  >
                    {removingId === item.variant_id ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-red-500 border-t-transparent" />
                    ) : (
                      <FiTrash2 size={15} />
                    )}
                  </button>
                </div>
                
                {/* Product Meta Section */}
                <div className="p-5 flex flex-col flex-grow border-t border-neutral-50/60">
                  <div className="flex-grow">
                    <Link href={`/customer/products/${item.product_id}`}>
                      <p className="text-[10px] uppercase tracking-widest text-[#b5836a] font-bold">
                        {item.brand_name || 'Beauty Brand'}
                      </p>
                      <h3 className="font-medium text-neutral-800 text-sm mt-1 line-clamp-2 hover:text-[#b5836a] transition-colors leading-snug">
                        {item.product_name}
                      </h3>
                    </Link>
                  </div>
                  
                  {/* Interaction & Pricing Row */}
                  <div className="flex items-center justify-between mt-5 pt-3 border-t border-neutral-100/70">
                    <span className="text-base font-semibold tracking-tight text-neutral-900">
                      {formatPrice(item.price)}
                    </span>
                    <button
                      onClick={() => addToCart(item.product_id, item.variant_id)}
                      disabled={addingToCart === item.product_id}
                      className="flex items-center gap-1.5 px-4 py-2 bg-[#b5836a] hover:bg-[#9a6a52] disabled:bg-neutral-300 text-white text-xs font-semibold rounded-xl transition-all duration-200 shadow-sm hover:shadow disabled:opacity-50"
                    >
                      {addingToCart === item.product_id ? (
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
// components/customer/Header.tsx
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  FiSearch, 
  FiHeart, 
  FiShoppingCart, 
  FiUser, 
  FiLogOut,
  FiMenu,
  FiX,
  FiChevronDown
} from 'react-icons/fi';
import { useAuth } from '@/app/context/AuthContext';
import { useCart } from '@/components/layout/CartProvider';
import SearchBar from '@/components/customer/SearchBar';

export default function Header({ className = '' }: { className?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  
  const isAuthPage = ['/login', '/customer/login', '/register', '/customer/register', '/forgot-password'].includes(pathname);
  
  if (isAuthPage) {
    return null;
  }

  const { cartCount, refreshCartCount } = useCart();
  const { user, isAuthenticated, logout } = useAuth();
  
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [isLoadingWishlist, setIsLoadingWishlist] = useState(true);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  // ✅ Load wishlist count from localStorage on mount (immediate display)
  useEffect(() => {
    const loadWishlistFromStorage = () => {
      // Try to get count from localStorage
      const savedCount = localStorage.getItem('wishlistCount');
      if (savedCount) {
        const count = parseInt(savedCount);
        if (!isNaN(count) && count >= 0) {
          setWishlistCount(count);
          console.log('📦 Loaded wishlist count from localStorage:', count);
          setIsLoadingWishlist(false);
          return;
        }
      }
      
      // Try to get from wishlist array
      try {
        const wishlistData = localStorage.getItem('customerWishlist');
        if (wishlistData) {
          const wishlist = JSON.parse(wishlistData);
          if (Array.isArray(wishlist) && wishlist.length > 0) {
            const count = wishlist.length;
            setWishlistCount(count);
            localStorage.setItem('wishlistCount', String(count));
            console.log('📦 Loaded wishlist from array:', count);
            setIsLoadingWishlist(false);
            return;
          }
        }
      } catch (error) {
        console.error('Error reading wishlist from localStorage:', error);
      }
      
      // If nothing found, set to 0
      setWishlistCount(0);
      setIsLoadingWishlist(false);
    };
    
    loadWishlistFromStorage();
  }, []);

  // ✅ Fetch wishlist count from server
  const fetchWishlistCount = useCallback(async () => {
    const token = localStorage.getItem('customerToken');
    
    if (!token) {
      const savedCount = localStorage.getItem('wishlistCount');
      if (savedCount) {
        setWishlistCount(parseInt(savedCount) || 0);
      } else {
        setWishlistCount(0);
      }
      setIsLoadingWishlist(false);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      console.log('🔄 Fetching wishlist count from server...');
      const res = await fetch('http://localhost:5000/api/customer/wishlist/count', {
        headers: { 'Authorization': `Bearer ${token}` },
        signal: abortControllerRef.current.signal,
      });
      
      if (res.ok) {
        const data = await res.json();
        const count = data.count || 0;
        console.log('📦 Wishlist count from server:', count);
        setWishlistCount(count);
        localStorage.setItem('wishlistCount', String(count));
      } else if (res.status === 401) {
        console.warn('Token invalid, clearing wishlist');
        localStorage.removeItem('customerToken');
        localStorage.removeItem('wishlistCount');
        setWishlistCount(0);
      } else {
        console.error('Failed to fetch wishlist count:', res.status);
        const savedCount = localStorage.getItem('wishlistCount');
        if (savedCount) {
          setWishlistCount(parseInt(savedCount) || 0);
        }
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('Error fetching wishlist count:', error);
        const savedCount = localStorage.getItem('wishlistCount');
        if (savedCount) {
          setWishlistCount(parseInt(savedCount) || 0);
        }
      }
    } finally {
      setIsLoadingWishlist(false);
    }
  }, []);

  // ✅ Fetch wishlist count when user logs in
  useEffect(() => {
    if (isAuthenticated) {
      fetchWishlistCount();
    } else {
      const savedCount = localStorage.getItem('wishlistCount');
      if (savedCount) {
        setWishlistCount(parseInt(savedCount) || 0);
      } else {
        setWishlistCount(0);
      }
      setIsLoadingWishlist(false);
    }
  }, [isAuthenticated, fetchWishlistCount]);

  // ✅ Listen for wishlist updates
  useEffect(() => {
    const handleWishlistUpdate = (event: Event) => {
      console.log('🔄 Header: Wishlist updated event received');
      // If the event has detail with count, use it
      const customEvent = event as CustomEvent;
      if (customEvent.detail?.count !== undefined) {
        const count = customEvent.detail.count;
        setWishlistCount(count);
        localStorage.setItem('wishlistCount', String(count));
        console.log('📦 Wishlist count updated from event:', count);
      } else {
        // Otherwise fetch from server
        fetchWishlistCount();
      }
    };

    const handleWishlistItemAdded = () => {
      console.log('🔄 Header: Wishlist item added');
      const newCount = wishlistCount + 1;
      setWishlistCount(newCount);
      localStorage.setItem('wishlistCount', String(newCount));
    };

    const handleWishlistItemRemoved = () => {
      console.log('🔄 Header: Wishlist item removed');
      const newCount = Math.max(0, wishlistCount - 1);
      setWishlistCount(newCount);
      localStorage.setItem('wishlistCount', String(newCount));
    };

    const handleCartUpdate = () => {
      console.log('🔄 Header: Cart updated');
      if (refreshCartCount) {
        refreshCartCount();
      }
    };

    // Add event listeners
    window.addEventListener('wishlistUpdated', handleWishlistUpdate);
    window.addEventListener('wishlistItemAdded', handleWishlistItemAdded);
    window.addEventListener('wishlistItemRemoved', handleWishlistItemRemoved);
    window.addEventListener('cartUpdated', handleCartUpdate);
    
    return () => {
      window.removeEventListener('wishlistUpdated', handleWishlistUpdate);
      window.removeEventListener('wishlistItemAdded', handleWishlistItemAdded);
      window.removeEventListener('wishlistItemRemoved', handleWishlistItemRemoved);
      window.removeEventListener('cartUpdated', handleCartUpdate);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchWishlistCount, refreshCartCount, wishlistCount]);

  // ✅ Refresh cart count when user logs in
  useEffect(() => {
    if (isAuthenticated && refreshCartCount) {
      refreshCartCount();
    }
  }, [isAuthenticated, refreshCartCount]);

  // ✅ Handle scroll
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Home', path: '/customer' },
    { name: 'Categories', path: '/customer/categories' },
    { name: 'Deals', path: '/customer/deals' },
    { name: 'About Us', path: '/customer/about' },
    { name: 'Contact', path: '/customer/contact' },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      setIsUserMenuOpen(false);
      setWishlistCount(0);
      localStorage.removeItem('wishlistCount');
      localStorage.removeItem('customerWishlist');
      if (refreshCartCount) {
        await refreshCartCount();
      }
      router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);
      router.push('/login');
    }
  };

  const getDisplayName = (): string => {
    if (!user) return 'User';
    if (user.username) return user.username;
    if (user.customer_name) return user.customer_name;
    if (user.email) return user.email.split('@')[0];
    return 'User';
  };

  const getAvatarLetter = (): string => {
    const name = getDisplayName();
    return name.charAt(0).toUpperCase();
  };

  return (
    <header className={`
      fixed top-0 left-0 right-0 z-50 transition-all duration-300
      ${isScrolled 
        ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-slate-100' 
        : 'bg-white border-b border-transparent'
      }
      ${className}
    `}>
      <div className="container mx-auto px-4 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-22 gap-4 lg:gap-8">
          
          {/* LEFT - Brand Logo */}
          <Link href="/customer" className="flex items-center gap-3 shrink-0 group">
            <div className="relative w-9 h-9 md:w-11 md:h-11 rounded-full border-2 border-teal-500/30 flex items-center justify-center bg-white transition-transform duration-300 group-hover:scale-105 shadow-sm shadow-teal-100">
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-teal-400 to-amber-300 opacity-20 blur-[2px] group-hover:opacity-40 transition-opacity"></div>
              <svg className="w-5 h-5 md:w-6 md:h-6 text-teal-600 relative z-10" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v18M12 3c2 4 6 6 6 10s-3.5 6-6 8M12 3c-2 4-6 6-6 10s3.5 6 6 8" />
              </svg>
            </div>
            <span className="text-lg md:text-xl font-normal tracking-tight text-slate-700 font-sans">
              Beauty <span className="text-teal-600/90 font-semibold">Glow</span>
            </span>
          </Link>

          {/* CENTER - Navigation */}
          <nav className="hidden xl:flex items-center gap-6 lg:gap-8 flex-shrink-0">
            {navLinks.map((link) => {
              const isActive = pathname === link.path;
              return (
                <Link
                  key={link.path}
                  href={link.path}
                  className={`
                    relative py-2 text-[14px] font-medium tracking-wide transition-colors duration-200
                    ${isActive 
                      ? 'text-teal-600 font-semibold' 
                      : 'text-slate-500 hover:text-teal-600'
                    }
                  `}
                >
                  {link.name}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-teal-500 to-cyan-400 rounded-full animate-in fade-in zoom-in-75 duration-300" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* RIGHT - Actions */}
          <div className="flex items-center flex-grow justify-end gap-3 md:gap-5">
            
            {/* Search Bar Component Injection */}
            <div className="hidden md:flex items-center flex-1 max-w-lg xl:max-w-2xl relative">
              <SearchBar />
            </div>

            <div className="flex items-center gap-1.5 md:gap-2.5">
              
              {/* Search Mobile Redirect Button */}
              <button 
                className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-slate-600 hover:text-teal-600 hover:bg-slate-50 transition"
                onClick={() => router.push('/customer/products')}
              >
                <FiSearch className="text-lg" />
              </button>

              {/* Wishlist */}
              <Link 
                href="/customer/wishlist" 
                className="relative w-10 h-10 rounded-full flex items-center justify-center text-slate-600 hover:text-teal-600 hover:bg-slate-50 transition-colors"
              >
                <FiHeart className="text-[20px]" />
                {wishlistCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-teal-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center shadow-sm animate-in fade-in zoom-in duration-200">
                    {wishlistCount > 99 ? '99+' : wishlistCount}
                  </span>
                )}
                {isLoadingWishlist && wishlistCount === 0 && (
                  <span className="absolute top-1.5 right-1.5 w-3 h-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-teal-500"></span>
                  </span>
                )}
              </Link>

              {/* Cart */}
              <Link 
                href="/customer/cart" 
                className="relative w-10 h-10 rounded-full flex items-center justify-center text-slate-600 hover:text-teal-600 hover:bg-slate-50 transition-colors"
              >
                <FiShoppingCart className="text-[20px]" />
                {cartCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-teal-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center shadow-sm animate-in fade-in zoom-in duration-200">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </Link>

              {/* Divider */}
              <div className="hidden sm:block h-5 w-[1px] bg-slate-200 mx-1.5"></div>

              {/* User Section */}
              <div className="relative">
                {isAuthenticated && user ? (
                  <>
                    <button
                      onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                      className="flex items-center gap-2 px-3 py-2 rounded-full bg-slate-50 border border-slate-100 hover:border-teal-200 hover:bg-teal-50/50 transition-all shadow-sm group"
                    >
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-500 to-cyan-400 text-white flex items-center justify-center text-sm font-semibold shadow-sm">
                        {getAvatarLetter()}
                      </div>
                      <span className="text-sm font-medium text-slate-700 max-w-[100px] truncate hidden sm:block">
                        {getDisplayName()}
                      </span>
                      <FiChevronDown className={`text-slate-400 text-sm transition-transform duration-200 ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {/* Dropdown Menu */}
                    {isUserMenuOpen && (
                      <div className="absolute right-0 top-12 w-56 bg-white rounded-xl shadow-xl border border-slate-100/80 py-2 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                        <div className="px-4 py-2 border-b border-slate-100 bg-slate-50/50">
                          <p className="text-xs font-semibold text-slate-800 truncate">
                            {user.customer_name || user.username || 'User'}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">
                            {user.email}
                          </p>
                        </div>
                        <Link 
                          href="/customer/profile"
                          className="flex items-center gap-3.5 px-4 py-3 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-teal-600 transition-colors"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          <FiUser className="text-slate-400 text-[18px]" />
                          My Profile
                        </Link>
                        <Link 
                          href="/customer/orders"
                          className="flex items-center gap-3.5 px-4 py-3 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-teal-600 transition-colors"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          <FiShoppingCart className="text-slate-400 text-[18px]" />
                          My Orders
                        </Link>
                        <div className="border-t border-slate-100 my-1"></div>
                        <button
                          onClick={handleLogout}
                          className="flex items-center gap-3.5 px-4 py-3 text-xs font-medium text-red-600 hover:bg-red-50 w-full text-left transition-colors"
                        >
                          <FiLogOut className="text-red-400 text-[18px]" />
                          Logout
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 text-white text-sm font-medium rounded-full hover:bg-teal-700 transition-all shadow-sm hover:shadow-md"
                  >
                    <FiUser className="text-sm" />
                    Login
                  </Link>
                )}
              </div>

              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="xl:hidden w-10 h-10 rounded-full flex items-center justify-center text-slate-600 hover:text-teal-600 hover:bg-slate-50 transition"
              >
                {isMobileMenuOpen ? <FiX className="text-2xl" /> : <FiMenu className="text-2xl" />}
              </button>

            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="xl:hidden py-4 border-t border-slate-100 animate-in fade-in duration-200">
            <nav className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  href={link.path}
                  className={`
                    px-4 py-3 rounded-xl text-sm font-medium transition-all
                    ${pathname === link.path 
                      ? 'text-teal-600 bg-teal-50/60 font-semibold' 
                      : 'text-slate-500 hover:text-teal-600 hover:bg-slate-50'
                    }
                  `}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {link.name}
                </Link>
              ))}
              
              {isAuthenticated && user && (
                <div className="px-4 py-3 mt-2 border-t border-slate-100">
                  <p className="text-sm font-medium text-slate-700">
                    👋 {getDisplayName()}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {user.email}
                  </p>
                </div>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
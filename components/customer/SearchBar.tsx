// components/customer/SearchBar.tsx
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { FiSearch, FiX } from 'react-icons/fi';

interface Product {
  product_id: number;
  product_name: string;
  brand_name?: string;
  price: number;
  image_url?: string;
}

export default function SearchBar() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSuggestions, setSearchSuggestions] = useState<Product[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Close suggestions dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  // Handle search with debounce
  const handleSearchChange = useCallback(async (query: string) => {
    setSearchQuery(query);
    setError(null);
    
    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Don't search for empty or very short queries
    if (query.trim().length < 2) {
      setSearchSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setIsSearching(true);
    
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const token = localStorage.getItem('customerToken');
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
        
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
        };
        
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        // ✅ FIXED: Correct endpoint
        const url = `${API_URL}/api/customer/search?q=${encodeURIComponent(query.trim())}&limit=5`;
        console.log('🔍 Searching URL:', url);
        
        const res = await fetch(url, { 
          headers,
          cache: 'no-cache'
        });

        console.log('📡 Response status:', res.status);

        if (!res.ok) {
          console.warn('Search failed with status:', res.status);
          setSearchSuggestions([]);
          setShowSuggestions(false);
          setError(`Search failed (${res.status})`);
          return;
        }

        const data = await res.json();
        console.log('📦 Search results:', data);
        
        // Handle different response structures
        let products = data;
        if (data.products) products = data.products;
        if (data.data) products = data.data;
        
        if (!Array.isArray(products)) {
          products = [];
        }
        
        setSearchSuggestions(products.slice(0, 5));
        setShowSuggestions(products.length > 0);
        
      } catch (error) {
        console.error('Search error:', error);
        setSearchSuggestions([]);
        setShowSuggestions(false);
        setError('Search service unavailable');
      } finally {
        setIsSearching(false);
      }
    }, 300);
  }, []);

  // Handle form submission
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowSuggestions(false);
      // Navigate to products page with search query
      router.push(`/customer/products?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  // Handle suggestion click
  const handleSuggestionClick = (product: Product) => {
    setSearchQuery('');
    setShowSuggestions(false);
    router.push(`/customer/products/${product.product_id}`);
  };

  // Clear search
  const handleClear = () => {
    setSearchQuery('');
    setSearchSuggestions([]);
    setShowSuggestions(false);
  };

  return (
    <div className="w-full relative" ref={searchRef}>
      <form onSubmit={handleSearchSubmit} className="w-full">
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-full px-5 py-2.5 transition-all duration-300 focus-within:border-teal-400 focus-within:bg-white focus-within:shadow-md focus-within:shadow-teal-50/50">
          <FiSearch className="text-slate-400 text-base flex-shrink-0" />
          <input 
            type="text" 
            placeholder="Search premium skincare, cosmetics, products..." 
            className="bg-transparent border-none outline-none text-sm w-full placeholder:text-slate-400 text-slate-700"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            onFocus={() => {
              if (searchSuggestions.length > 0 && searchQuery.length >= 2) {
                setShowSuggestions(true);
              }
            }}
            aria-label="Search products"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={handleClear}
              className="flex-shrink-0 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <FiX className="text-base" />
            </button>
          )}
          {isSearching && (
            <div className="flex-shrink-0">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-teal-500 border-t-transparent"></div>
            </div>
          )}
        </div>
      </form>

      {/* Error Message */}
      {error && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-red-50 text-red-600 text-sm px-4 py-2 rounded-lg border border-red-200">
          {error}
        </div>
      )}

      {/* Search Suggestions Dropdown */}
      {showSuggestions && searchSuggestions.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="py-2 max-h-96 overflow-y-auto">
            {searchSuggestions.map((product) => (
              <button
                key={product.product_id}
                onClick={() => handleSuggestionClick(product)}
                className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-slate-50 transition-colors text-left"
              >
                {product.image_url && (
                  <img 
                    src={product.image_url} 
                    alt={product.product_name}
                    className="w-10 h-10 object-cover rounded-lg flex-shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700 truncate">
                    {product.product_name}
                  </p>
                  <div className="flex items-center gap-2">
                    {product.brand_name && (
                      <span className="text-xs text-slate-500">{product.brand_name}</span>
                    )}
                    <span className="text-xs text-teal-600 font-semibold">
                      ${Number(product.price).toFixed(2)}
                    </span>
                  </div>
                </div>
                <FiSearch className="text-slate-400 text-sm flex-shrink-0" />
              </button>
            ))}
          </div>
          <div className="border-t border-slate-100">
            <button
              onClick={() => {
                setShowSuggestions(false);
                router.push(`/customer/products?search=${encodeURIComponent(searchQuery)}`);
              }}
              className="w-full px-4 py-2.5 text-sm text-center text-teal-600 hover:bg-teal-50 transition-colors font-medium"
            >
              View all results for "{searchQuery}"
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
// hooks/useWishlist.ts
'use client';

import { useState, useEffect, useCallback } from 'react';

interface WishlistItem {
  product_id: number;
  product_name: string;
  price: number;
  brand_name: string;
  image_url: string;
  variant_id?: number;
  added_at?: string;
  description?: string;
}

interface UseWishlistReturn {
  items: WishlistItem[];
  loading: boolean;
  error: string | null;
  addToWishlist: (productId: number) => Promise<boolean>;
  removeFromWishlist: (variantId: number) => Promise<boolean>;
  isInWishlist: (productId: number) => boolean;
  clearWishlist: () => Promise<boolean>;
  refresh: () => Promise<void>;
  count: number;
}

export function useWishlist(): UseWishlistReturn {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [count, setCount] = useState<number>(0);

  // ✅ Get token from localStorage
  const getToken = () => {
    return localStorage.getItem('customerToken');
  };

  const fetchWishlist = useCallback(async (): Promise<void> => {
    const token = getToken();
    if (!token) {
      setItems([]);
      setCount(0);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Fetching wishlist...');
      const response = await fetch('http://localhost:5000/api/customer/wishlist', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('📡 Response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('📦 Wishlist data:', data);
        
        // ✅ Handle different response formats
        let wishlistArray = [];
        if (Array.isArray(data)) {
          wishlistArray = data;
        } else if (data.data && Array.isArray(data.data)) {
          wishlistArray = data.data;
        } else if (data.wishlist && Array.isArray(data.wishlist)) {
          wishlistArray = data.wishlist;
        }
        
        setItems(wishlistArray);
        setCount(wishlistArray.length);
      } else if (response.status === 401) {
        // Token expired or invalid
        localStorage.removeItem('customerToken');
        setItems([]);
        setCount(0);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to fetch wishlist');
      }
    } catch (err) {
      console.error('Error fetching wishlist:', err);
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchWishlistCount = useCallback(async (): Promise<number> => {
    const token = getToken();
    if (!token) return 0;

    try {
      const response = await fetch('http://localhost:5000/api/customer/wishlist/count', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        return data.count || 0;
      }
      return 0;
    } catch (error) {
      console.error('Error fetching wishlist count:', error);
      return 0;
    }
  }, []);

  // ✅ Add to wishlist - accepts product_id
  const addToWishlist = useCallback(async (productId: number): Promise<boolean> => {
    const token = getToken();
    if (!token) {
      setError('Please login first');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('🛍️ Adding to wishlist:', productId);
      
      const response = await fetch('http://localhost:5000/api/customer/wishlist/add', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ product_id: productId }), // ✅ Use product_id (with underscore)
      });

      const data = await response.json();

      if (response.ok) {
        console.log('✅ Added to wishlist');
        await fetchWishlist();
        // ✅ Update count
        const newCount = await fetchWishlistCount();
        setCount(newCount);
        // ✅ Dispatch event for header
        window.dispatchEvent(new Event('wishlistUpdated'));
        return true;
      } else {
        setError(data.message || 'Failed to add to wishlist');
        return false;
      }
    } catch (err) {
      console.error('Error adding to wishlist:', err);
      setError(err instanceof Error ? err.message : 'Network error');
      return false;
    } finally {
      setLoading(false);
    }
  }, [fetchWishlist, fetchWishlistCount]);

  // ✅ Remove from wishlist - accepts variant_id
  const removeFromWishlist = useCallback(async (variantId: number): Promise<boolean> => {
    const token = getToken();
    if (!token) {
      setError('Please login first');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('🗑️ Removing from wishlist:', variantId);
      
      const response = await fetch(`http://localhost:5000/api/customer/wishlist/${variantId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        console.log('✅ Removed from wishlist');
        await fetchWishlist();
        // ✅ Update count
        const newCount = await fetchWishlistCount();
        setCount(newCount);
        // ✅ Dispatch event for header
        window.dispatchEvent(new Event('wishlistUpdated'));
        return true;
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to remove from wishlist');
        return false;
      }
    } catch (err) {
      console.error('Error removing from wishlist:', err);
      setError(err instanceof Error ? err.message : 'Network error');
      return false;
    } finally {
      setLoading(false);
    }
  }, [fetchWishlist, fetchWishlistCount]);

  // ✅ Check if product is in wishlist
  const isInWishlist = useCallback((productId: number): boolean => {
    return items.some(item => item.product_id === productId);
  }, [items]);

  // ✅ Clear wishlist
  const clearWishlist = useCallback(async (): Promise<boolean> => {
    const token = getToken();
    if (!token) {
      setError('Please login first');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      // You may need to implement a clear endpoint
      // For now, remove all items one by one
      for (const item of items) {
        if (item.variant_id) {
          await fetch(`http://localhost:5000/api/customer/wishlist/${item.variant_id}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          });
        }
      }
      
      await fetchWishlist();
      setCount(0);
      window.dispatchEvent(new Event('wishlistUpdated'));
      return true;
    } catch (err) {
      console.error('Error clearing wishlist:', err);
      setError(err instanceof Error ? err.message : 'Network error');
      return false;
    } finally {
      setLoading(false);
    }
  }, [items, fetchWishlist]);

  // ✅ Refresh wishlist
  const refresh = useCallback(async (): Promise<void> => {
    await fetchWishlist();
    const newCount = await fetchWishlistCount();
    setCount(newCount);
  }, [fetchWishlist, fetchWishlistCount]);

  // ✅ Initial fetch
  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  return {
    items,
    loading,
    error,
    addToWishlist,
    removeFromWishlist,
    isInWishlist,
    clearWishlist,
    refresh,
    count,
  };
}
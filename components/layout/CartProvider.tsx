// components/layout/CartProvider.tsx

'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { usePathname } from 'next/navigation';

interface CartContextType {
  cartCount: number;
  setCartCount: (count: number) => void;
  updateCartCount: () => Promise<void>;
  addToCart: (productId: number, quantity: number, variantId?: number | null) => Promise<boolean>;
  refreshCartCount: () => Promise<void>;
  clearCartCount: () => void;
}

export const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartCount, setCartCount] = useState(0);
  const pathname = usePathname();

  const isAuthPage = ['/login', '/customer/login', '/register', '/customer/register', '/forgot-password'].includes(pathname);

  // ✅ Listen for cart update events
  useEffect(() => {
    const handleCartUpdate = () => {
      console.log('🔄 Cart updated event received');
      updateCartCount();
    };

    window.addEventListener('cartUpdated', handleCartUpdate);
    
    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdate);
    };
  }, []);

  useEffect(() => {
    if (isAuthPage) {
      setCartCount(0);
      localStorage.removeItem('cartCount');
      return;
    }

    const fetchInitialCart = async () => {
      await updateCartCount();
    };
    fetchInitialCart();
  }, [isAuthPage]);

  const updateCartCount = async () => {
    const token = localStorage.getItem('customerToken');
    if (!token) {
      setCartCount(0);
      localStorage.removeItem('cartCount');
      return;
    }

    try {
      console.log('🔄 Fetching cart count...');
      const res = await fetch('http://localhost:5000/api/customer/cart/count', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.status === 204) {
        console.log('📭 Cart is empty (204)');
        setCartCount(0);
        localStorage.setItem('cartCount', '0');
        return;
      }

      if (!res.ok) {
        console.error('Cart count API error:', res.status);
        setCartCount(0);
        localStorage.setItem('cartCount', '0');
        return;
      }

      const data = await res.json();
      console.log('📦 Cart count response:', data);
      
      const count = data.count || 0;
      setCartCount(count);
      localStorage.setItem('cartCount', count.toString());
    } catch (error) {
      console.error('Error fetching cart count:', error);
      setCartCount(0);
      localStorage.setItem('cartCount', '0');
    }
  };

  const clearCartCount = () => {
    setCartCount(0);
    localStorage.removeItem('cartCount');
  };

  const refreshCartCount = async () => {
    console.log('🔄 Refreshing cart count...');
    await updateCartCount();
  };

  const addToCart = async (productId: number, quantity: number = 1, variantId?: number | null): Promise<boolean> => {
    const token = localStorage.getItem('customerToken');
    if (!token) {
      alert('Please login first 👤');
      return false;
    }

    try {
      const payload: any = {
        product_id: productId,
        quantity: quantity
      };
      
      if (variantId) {
        payload.variant_id = variantId;
      }

      console.log('🛒 Adding to cart:', payload);

      const res = await fetch('http://localhost:5000/api/customer/cart/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      console.log('📦 Add to cart response:', data);

      if (res.ok) {
        // ✅ Force update cart count
        await updateCartCount();
        // ✅ Dispatch event for other components
        window.dispatchEvent(new Event('cartUpdated'));
        return true;
      } else {
        alert(data.message || 'Failed to add to cart');
        return false;
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      alert('Failed to add to cart');
      return false;
    }
  };

  return (
    <CartContext.Provider value={{ 
      cartCount, 
      setCartCount, 
      updateCartCount, 
      addToCart,
      refreshCartCount,
      clearCartCount
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
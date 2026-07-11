'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { cartApi } from '@/lib/api/cart'; //[cite: 16]

interface CartContextType {
  cartCount: number;
  refreshCartCount: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [cartCount, setCartCount] = useState<number>(0);

  const refreshCartCount = async () => {
    // ✅ localstorage ထဲက token ကို ယူပါမယ်
    const token = localStorage.getItem('customerToken');
    if (!token) {
      setCartCount(0);
      return;
    }

    try {
      // ✅ getCart အစား သင့်ရဲ့ မူရင်း method ဖြစ်တဲ့ 'get(token)' ကို သုံးပါတယ်
      const res = await cartApi.get(token); 
      
      // ✅ Type Error ပျောက်အောင် sum: number နဲ့ item: any ထည့်ပေးလိုက်ပါတယ်
      if (res && res.data && res.data.items) {
        const total = res.data.items.reduce((sum: number, item: any) => sum + item.quantity, 0);
        setCartCount(total);
      }
    } catch (error) {
      console.error('Context Error updating cart:', error);
    }
  };

  useEffect(() => {
    refreshCartCount();
    window.addEventListener('cartUpdated', refreshCartCount);
    return () => window.removeEventListener('cartUpdated', refreshCartCount);
  }, []);

  return (
    <CartContext.Provider value={{ cartCount, refreshCartCount }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};
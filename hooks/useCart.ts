// hooks/useCart.ts
'use client';

import { useState, useEffect, useCallback } from 'react';

// Types
interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  originalPrice?: number;
  quantity: number;
  image?: string;
  size?: string;
  color?: string;
  discount?: number;
  stock?: number;
}

interface CartSummary {
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
  subtotal: number;
  discount: number;
  shipping: number;
  grandTotal: number;
}

interface AddToCartParams {
  productId: string;
  quantity: number;
  size?: string;
  color?: string;
}

interface UseCartReturn extends CartSummary {
  loading: boolean;
  error: string | null;
  addToCart: (params: AddToCartParams) => Promise<boolean>;
  removeFromCart: (itemId: string) => Promise<boolean>;
  updateQuantity: (itemId: string, quantity: number) => Promise<boolean>;
  clearCart: () => Promise<boolean>;
  refresh: () => Promise<void>;
  getTotalPrice: () => number;
  getTotalItems: () => number;
}

export function useCart(): UseCartReturn {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [totalPrice, setTotalPrice] = useState<number>(0);
  const [subtotal, setSubtotal] = useState<number>(0);
  const [discount, setDiscount] = useState<number>(0);
  const [shipping, setShipping] = useState<number>(0);
  const [grandTotal, setGrandTotal] = useState<number>(0);

  // Calculate totals
  const calculateTotals = useCallback((cartItems: CartItem[]): void => {
    const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const subtotalAmount = cartItems.reduce(
      (sum, item) => sum + (item.price * item.quantity),
      0
    );
    
    // Calculate discount (10% off if subtotal > 100)
    const discountAmount = subtotalAmount > 100 ? subtotalAmount * 0.1 : 0;
    
    // Free shipping for orders over $50
    const shippingAmount = subtotalAmount > 50 ? 0 : 5.99;
    
    const totalAmount = subtotalAmount - discountAmount + shippingAmount;

    setTotalItems(itemCount);
    setSubtotal(subtotalAmount);
    setDiscount(discountAmount);
    setShipping(shippingAmount);
    setGrandTotal(totalAmount);
    setTotalPrice(totalAmount);
  }, []);

  // Fetch cart from API
  const fetchCart = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/customer/cart', {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data: CartItem[] = await response.json();
        setItems(data);
        calculateTotals(data);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to fetch cart');
        setItems([]);
        calculateTotals([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
      setItems([]);
      calculateTotals([]);
    } finally {
      setLoading(false);
    }
  }, [calculateTotals]);

  // Add to cart
  const addToCart = useCallback(async (params: AddToCartParams): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/customer/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
        credentials: 'include',
      });

      if (response.ok) {
        await fetchCart();
        return true;
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to add item');
        return false;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
      return false;
    } finally {
      setLoading(false);
    }
  }, [fetchCart]);

  // Remove from cart
  const removeFromCart = useCallback(async (itemId: string): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/customer/cart/${itemId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        await fetchCart();
        return true;
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to remove item');
        return false;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
      return false;
    } finally {
      setLoading(false);
    }
  }, [fetchCart]);

  // Update quantity
  const updateQuantity = useCallback(async (itemId: string, quantity: number): Promise<boolean> => {
    if (quantity < 1) {
      return removeFromCart(itemId);
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/customer/cart/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ quantity }),
        credentials: 'include',
      });

      if (response.ok) {
        await fetchCart();
        return true;
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to update quantity');
        return false;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
      return false;
    } finally {
      setLoading(false);
    }
  }, [fetchCart, removeFromCart]);

  // Clear cart
  const clearCart = useCallback(async (): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/customer/cart/clear', {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        await fetchCart();
        return true;
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to clear cart');
        return false;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
      return false;
    } finally {
      setLoading(false);
    }
  }, [fetchCart]);

  // Initial fetch
  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  // Helper functions
  const getTotalPrice = useCallback((): number => totalPrice, [totalPrice]);
  const getTotalItems = useCallback((): number => totalItems, [totalItems]);

  return {
    items,
    totalItems,
    totalPrice,
    subtotal,
    discount,
    shipping,
    grandTotal,
    loading,
    error,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    refresh: fetchCart,
    getTotalPrice,
    getTotalItems,
  };
}
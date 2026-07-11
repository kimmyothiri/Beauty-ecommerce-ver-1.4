// lib/api/cart.ts

import { api } from '../../config/api';
import type { Cart, CartItem, ApiResponse } from '@/types';

export const cartApi = {
  // Get full cart details
  get: (token: string) =>
    api.get<ApiResponse<Cart>>('/customer/cart', token),

  // Add item to cart
  add: async (token: string, productId: number, quantity: number = 1, variantId?: number | null) => {
    try {
      const response = await api.post<ApiResponse<{ success: boolean; message: string }>>(
        '/cart/add',
        {
          product_id: productId,
          quantity: quantity,
          variant_id: variantId || null
        },
        token
      );
      return response;
    } catch (error) {
      console.error('Error adding to cart:', error);
      throw error;
    }
  },

  // Update cart item quantity
  update: (token: string, itemId: number, quantity: number) =>
    api.put<ApiResponse<{ success: boolean }>>(
      `/customer/cart/${itemId}`,
      { quantity },
      token
    ),

  // Remove item from cart
  remove: (token: string, itemId: number) =>
    api.delete<ApiResponse<{ success: boolean }>>(`/customer/cart/${itemId}`, token),

  // Get cart item count only
  getCount: (token: string) =>
    api.get<ApiResponse<{ count: number }>>('/customer/cart/count', token),
};
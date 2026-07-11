// lib/api/cart.ts (axios version)

import { api } from '../../config/api';
import type { Cart, CartItem, ApiResponse } from '@/types';

export const cartApi = {
  get: async (token: string) => {
    const response = await api.get<ApiResponse<Cart>>('/customer/cart', token);
    return response.data;
  },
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
      return response.data;
    } catch (error) {
      console.error('Error adding to cart:', error);
      throw error;
    }
  },

  update: async (token: string, itemId: number, quantity: number) => {
    const response = await api.put<ApiResponse<{ success: boolean }>>(
      `/customer/cart/${itemId}`,
      { quantity },
      token
    );
    return response.data;
  },

  remove: async (token: string, itemId: number) => {
    const response = await api.delete<ApiResponse<{ success: boolean }>>(
      `/customer/cart/${itemId}`,
      token
    );
    return response.data;
  },

  getCount: async (token: string) => {
    const response = await api.get<ApiResponse<{ count: number }>>(
      '/customer/cart/count',
      token
    );
    return response.data;
  },
};
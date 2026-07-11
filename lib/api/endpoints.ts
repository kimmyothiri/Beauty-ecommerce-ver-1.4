import { api, getToken } from  '../../config/api';
import type { Cart, CartItem, Product, Order, ApiResponse } from '@/types';

// ============ CART ============
export const cartApi = {
  getCart: () => {
    const token = getToken();
    return api.get<{ items: CartItem[] }>('/customer/cart', token);
  },

  addItem: (variantId: number, quantity: number) => {
    const token = getToken();
    return api.post('/customer/cart', { variant_id: variantId, quantity }, token);
  },

  updateItem: (itemId: number, quantity: number) => {
    const token = getToken();
    return api.put(`/customer/cart/${itemId}`, { quantity }, token);
  },

  removeItem: (itemId: number) => {
    const token = getToken();
    return api.delete(`/customer/cart/${itemId}`, token);
  },

  getCount: () => {
    const token = getToken();
    return api.get<{ count: number }>('/customer/cart/count', token);
  },
};

// ============ PRODUCTS ============
export const productApi = {
  getProducts: (params?: { category?: string; search?: string; limit?: number }) => {
    const query = new URLSearchParams(params as any).toString();
    return api.get<{ items: Product[]; total: number }>(`/customer/products?${query}`);
  },

  getProduct: (id: number) => {
    return api.get<Product>(`/customer/product/${id}`);
  },

  search: (q: string, limit: number = 8) => {
    return api.get<{ items: Product[] }>(`/customer/products/search?q=${encodeURIComponent(q)}&limit=${limit}`);
  },
};

// ============ ORDERS ============
export const orderApi = {
  createOrder: (orderData: any) => {
    const token = getToken();
    return api.post<{ order_id: number }>('/customer/orders', orderData, token);
  },

  getOrders: () => {
    const token = getToken();
    return api.get<{ items: Order[] }>('/customer/orders', token);
  },

  getOrder: (id: number) => {
    const token = getToken();
    return api.get<Order>(`/customer/orders/${id}`, token);
  },
};

// ============ AUTH ============
export const authApi = {
  login: (email: string, password: string) => {
    return api.post<{ token: string; user: any }>('/auth/customer/login', {
      email,
      password,
    });
  },

  register: (data: any) => {
    return api.post<{ token: string; user: any }>('/auth/customer/register', data);
  },

  getProfile: () => {
    const token = getToken();
    return api.get('/customer/profile', token);
  },
};

// ============ PAYMENT ============
export const paymentApi = {
  getMethods: () => {
    return api.get<{ methods: any[] }>('/payments/methods');
  },
};
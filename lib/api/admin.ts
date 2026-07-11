import { api } from '../../config/api';
import type { ApiResponse, Product, Order, User, Category, Brand } from '../../types';

export interface InventoryItem {
  product_id: number;
  product_name: string;
  brand_name: string;
  variant_id: number;
  color?: string;
  size?: string;
  total_stock: number;
  reorder_level?: number;
  last_updated: string;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
}

export interface SalesData {
  labels: string[];
  values: number[];
  total: number;
  orders: number;
  average: number;
  growth?: number;
}

export interface DashboardData {
  daily: SalesData;
  monthly: SalesData;
  yearly: SalesData;
  topProducts: Array<{ product_id: number; product_name: string; total_sold: number; revenue: number }>;
  recentOrders: Array<{ order_id: number; customer_name: string; total_amount: number; status: string; order_date: string }>;
  summary: {
    total_revenue: number;
    total_orders: number;
    average_order_value: number;
    top_selling_product: string;
    total_products_sold: number;
  };
}

export const adminApi = {
  // Dashboard
  getSales: (token: string, params: { range: string; date?: string; month?: string; year?: string }) =>
    api.get<ApiResponse<DashboardData>>(`/admin/sales?${new URLSearchParams(params).toString()}`, token),

  // Suppliers
  getSuppliers: (token: string) =>
    api.get<ApiResponse<Array<{ supplier_id: number; supplier_name: string }>>>('/admin/suppliers', token),

  // Customers
  getCustomers: (token: string) =>
    api.get<ApiResponse<User[]>>('/admin/customers', token),

  getCustomerById: (token: string, id: number) =>
    api.get<ApiResponse<User>>(`/admin/customers/${id}`, token),

  createCustomer: (token: string, data: Partial<User>) =>
    api.post<ApiResponse<{ success: boolean }>>('/admin/customers', data, token),

  // Inventory
  getInventory: (token: string) =>
    api.get<ApiResponse<InventoryItem[]>>('/admin/inventory', token),

  updateInventory: (token: string, variantId: number, quantity: number) =>
    api.patch<ApiResponse<{ new_stock: number }>>(`/admin/inventory/${variantId}`, { quantity }, token),

  getLowStock: (token: string, threshold?: number) =>
    api.get<ApiResponse<InventoryItem[]>>(`/admin/inventory/low-stock?threshold=${threshold || 10}`, token),

  // Categories (Admin)
  createCategory: (token: string, data: { category_name: string; description?: string }) =>
    api.post<ApiResponse<{ category_id: number }>>('/categories', data, token),

  updateCategory: (token: string, id: number, data: { category_name: string; description?: string }) =>
    api.put<ApiResponse<{ success: boolean }>>(`/categories/${id}`, data, token),

  deleteCategory: (token: string, id: number) =>
    api.delete<ApiResponse<{ success: boolean }>>(`/categories/${id}`, token),
};
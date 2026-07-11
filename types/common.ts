// src/types/common.ts

export type Status = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'active' | 'inactive';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';
export type CustomerStatus = 'active' | 'inactive' | 'new' | 'vip' | 'blocked';

export interface Timestamps {
  created_at: string;
  updated_at: string;
}

export interface Address {
  address: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
}

export interface ContactInfo {
  email: string;
  phone_number?: string;
}

// Sales / Dashboard Types
export interface SalesData {
  labels: string[];
  values: number[];
  total: number;
  orders: number;
  average: number;
  growth?: number;
}

export interface TopProduct {
  product_id: number;
  product_name: string;
  total_sold: number;
  revenue: number;
}

export interface RecentOrder {
  order_id: number;
  customer_name: string;
  total_amount: number;
  status: Status;
  order_date: string;
}

export interface SalesSummary {
  total_revenue: number;
  total_orders: number;
  average_order_value: number;
  top_selling_product: string;
  total_products_sold: number;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
// src/types/order.ts
import { Status, PaymentStatus } from './common';
export interface Order {
  order_id: number;
  order_number: string;
  customer_id: number;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  total_amount?: number;  // ← Add for admin
  shipping_address: ShippingAddress;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
  // Admin fields
  customer_name?: string;
  email?: string;
  phone_number?: string;
  address?: string;
  payment_method?: string;
  transaction_id?: string;
  screenshot_url?: string;
  order_status?: Status;
}

export interface OrderItem {
  order_item_id: number;
  variant_id: number;
  product_name: string;
  quantity: number;
  price: number;
  total: number;
  subtotal?: number;  // ← Add for compatibility
  image_url: string;
}

export interface ShippingAddress {
  full_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  country: string;
}
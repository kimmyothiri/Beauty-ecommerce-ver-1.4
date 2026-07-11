// Cart-related types

import { ProductVariation } from './product';
export interface CartItem {
  cart_item_id: number;
  variant_id: number;
  product_id: number;
  quantity: number;
  product_name: string;
  price: number;
  image_url: string;
  color?: string;
  size?: string;
  stock_quantity?: number;
}

export interface Cart {
  items: CartItem[];
  total: number;
  cart_id: number;
}


export interface Cart {
  cart_id: number;
  customer_id: number;
  created_at: string;
  updated_at: string;
  items: CartItem[];
}


export interface CartWithDetails {
  items: CartItem[];
  total: number;
  cart_id: number;
}

export interface AddToCartRequest {
  variant_id: number;
  quantity: number;
}

export interface UpdateCartItemRequest {
  quantity: number;
}
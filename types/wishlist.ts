// src/types/wishlist.ts
import { Product } from './product';  // ← ADD THIS IMPORT

export interface Wishlist {
  wishlist_id: number;
  customer_id: number;
  created_at: string;
  items: WishlistItem[];
}

export interface WishlistItem {
  wishlist_item_id: number;
  wishlist_id: number;
  variant_id: number;
  added_at: string;
  product_name?: string;
  price?: number;
  image_url?: string;
  brand_name?: string;
  product?: Product;
}

export interface AddToWishlistRequest {
  variant_id: number;
}
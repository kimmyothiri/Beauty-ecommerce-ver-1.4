// types/product.ts

export interface Product {
  product_id: number;
  product_name: string;
  description?: string;
  
  // ✅ Make brand_name optional
  brand_name?: string;
  brand_id?: number;
  
  // ✅ Make supplier fields optional
  supplier_name?: string;
  supplier_id?: number;
  
  price: number;
  original_price?: number;
  image_url?: string;
  stock_quantity?: number;
  is_active: boolean;
  category_id?: number;
  category_name?: string;
  created_at?: string;
  updated_at?: string;
  
  // Product statistics
  rating?: number;
  reviews_count?: number;
  
  // For product variants
  variations?: ProductVariant[];
  discount_percent?: number;
  is_deal?: boolean;
}

export interface ProductVariant {
  variant_id: number;
  product_id: number;
  color?: string;
  size?: string;
  price: number;
  stock_quantity: number;  // ✅ Keep consistent with your API
  image_url?: string;
  sku?: string;
  average_rating?: number;
  total_reviews?: number;
  is_active?:boolean;
}

export interface ProductImage {
  image_id: number;
  product_id: number;
  image_url: string;
  is_primary: boolean;
  created_at: string;
}

export interface Category {
  category_id: number;
  category_name: string;
  description?: string;
  created_at: string;
}

export interface Brand {
  brand_id: number;
  brand_name: string;
  description?: string;
  created_at: string;
}

export interface Supplier {
  supplier_id: number;
  supplier_name: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  created_at: string;
}

export interface InventoryItem {
  variant_id: number;
  product_id: number;
  product_name: string;
  brand_name?: string;
  color?: string;
  size?: string;
  quantity_in_stock: number;
  reorder_level?: number;
  last_updated?: string;
  total_stock?:number;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
}

export interface ProductFilters {
  category?: number;
  brand?: number;
  search?: string;
  min_price?: number;
  max_price?: number;
  sort?: 'price_low' | 'price_high' | 'newest' | 'popular';
  limit?: number;
  offset?: number;
}

export interface CreateProductRequest {
  product_name: string;
  price: number;
  description?: string;
  brand_id?: number;
  supplier_id?: number;
  stock_quantity?: number;
  is_active?: boolean;
  image_url?: string;
  variations?: Omit<ProductVariant, 'variant_id' | 'product_id'>[];
}

export interface UpdateProductRequest extends Partial<CreateProductRequest> {
  product_id: number;
}

export interface ProductVariation {
  variant_id: number;
  product_id: number;
  size?: string;
  color?: string;
  price: number;
  stock?: number;
  sku?: string;
  average_rating?: number;
  total_reviews?: number;
}
// ✅ NEW: Normalize stock from any API response
export function getStockQuantity(item: any): number {
  if (item.stock_quantity !== undefined && item.stock_quantity !== null) {
    return Number(item.stock_quantity);
  }
  if (item.quantity_in_stock !== undefined && item.quantity_in_stock !== null) {
    return Number(item.quantity_in_stock);
  }
  if (item.stock !== undefined && item.stock !== null) {
    return Number(item.stock);
  }
  return 0;
}

// ✅ NEW: Normalize active status
export function isProductActive(product: any): boolean {
  if (product.is_active !== undefined) {
    return product.is_active === true || product.is_active === 1 || product.is_active === 'true';
  }
  if (product.status !== undefined) {
    return product.status === 'active' || product.status === 'published';
  }
  return true;
}
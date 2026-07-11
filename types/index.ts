// src/types/index.ts

// Common
export * from './common';

// Domain-specific
export * from './user';
export * from './product';
export * from './order';
export * from './cart';
export * from './wishlist';
export * from './payment';
export * from './review';
export * from './customer';

// Re-export common types
export type {
  ApiResponse,
  PaginationParams,
  PaginatedResponse,
  Address,
  ContactInfo,
  Timestamps,
  Status,
  PaymentStatus,
  StockStatus,
  CustomerStatus,
  SalesData,
  TopProduct,
  RecentOrder,
  SalesSummary
} from './common';

// Re-export user types
export type {
  User,
  UserProfile,
  AuthRequest,
  AuthResponse,
  RegisterRequest
} from './user';

// ✅ Re-export product types (NOT functions)
export type {
  Product,
  ProductImage,
  ProductVariant,
  ProductVariation,
  Category,
  Brand,
  Supplier,
  ProductFilters,
  CreateProductRequest,
  UpdateProductRequest,
  InventoryItem
} from './product';

// ✅ Export helper functions (these are NOT types)
export { 
  getStockQuantity,
  isProductActive
} from './product';

// Re-export order types
export type {
  Order,
  OrderItem,
  ShippingAddress
} from './order';

// Re-export cart types
export type {
  Cart,
  CartItem,
  CartWithDetails,
  AddToCartRequest,
  UpdateCartItemRequest
} from './cart';

// Re-export wishlist types
export type {
  Wishlist,
  WishlistItem,
  AddToWishlistRequest
} from './wishlist';

// Re-export payment types
export type {
  Payment,
  PaymentMethod,
  CreatePaymentMethodRequest,
  UpdatePaymentMethodRequest,
  PaymentStats
} from './payment';

// Re-export review types
export type {
  Review,
  ReviewWithProduct,
  ReviewSummary,
  CreateReviewRequest,
  UpdateReviewRequest,
  ReviewFilters
} from './review';
// hooks/useProducts.ts
'use client';

import { useState, useEffect, useCallback } from 'react';

// Types
interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  images: string[];
  category: string;
  subcategory?: string;
  brand?: string;
  sizes?: string[];
  colors?: Color[];
  rating: number;
  reviews: number;
  discount?: number;
  stock: number;
  inStock: boolean;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

interface Color {
  name: string;
  hex: string;
  image?: string;
}

interface ProductFilters {
  category?: string;
  subcategory?: string;
  minPrice?: number;
  maxPrice?: number;
  sizes?: string[];
  colors?: string[];
  rating?: number;
  sortBy?: 'newest' | 'price-low' | 'price-high' | 'popular';
  page?: number;
  limit?: number;
  search?: string;
}

interface ProductsResponse {
  products: Product[];
  total: number;
  page: number;
  totalPages: number;
  hasMore: boolean;
}

interface UseProductsReturn {
  products: Product[];
  loading: boolean;
  error: string | null;
  total: number;
  page: number;
  totalPages: number;
  hasMore: boolean;
  filters: ProductFilters;
  setFilters: (filters: ProductFilters) => void;
  resetFilters: () => void;
  loadMore: () => void;
  refresh: () => void;
  getProduct: (id: string) => Promise<Product | null>;
}

const defaultFilters: ProductFilters = {
  sortBy: 'newest',
  page: 1,
  limit: 20,
};

export function useProducts(initialFilters: ProductFilters = {}): UseProductsReturn {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [filters, setFilters] = useState<ProductFilters>({
    ...defaultFilters,
    ...initialFilters,
  });

  // Fetch products
  const fetchProducts = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      setError(null);

      // Build query string
      const params = new URLSearchParams();
      
      if (filters.category) params.append('category', filters.category);
      if (filters.subcategory) params.append('subcategory', filters.subcategory);
      if (filters.minPrice) params.append('minPrice', filters.minPrice.toString());
      if (filters.maxPrice) params.append('maxPrice', filters.maxPrice.toString());
      if (filters.sizes?.length) params.append('sizes', filters.sizes.join(','));
      if (filters.colors?.length) params.append('colors', filters.colors.join(','));
      if (filters.rating) params.append('rating', filters.rating.toString());
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      if (filters.search) params.append('search', filters.search);
      
      const pageNum = filters.page || 1;
      const limitNum = filters.limit || 20;
      params.append('page', pageNum.toString());
      params.append('limit', limitNum.toString());

      const url = `/api/products?${params.toString()}`;
      
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data: ProductsResponse = await response.json();
        
        // Append or replace products based on page
        if (pageNum === 1) {
          setProducts(data.products);
        } else {
          setProducts(prev => [...prev, ...data.products]);
        }
        
        setTotal(data.total);
        setPage(data.page);
        setTotalPages(data.totalPages);
        setHasMore(data.hasMore);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to fetch products');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Update filters
  const updateFilters = useCallback((newFilters: ProductFilters): void => {
    setFilters(prev => ({
      ...prev,
      ...newFilters,
      page: 1, // Reset page when filters change
    }));
  }, []);

  // Reset filters
  const resetFilters = useCallback((): void => {
    setFilters({
      ...defaultFilters,
      ...initialFilters,
      page: 1,
    });
  }, [initialFilters]);

  // Load more (next page)
  const loadMore = useCallback((): void => {
    if (hasMore && !loading) {
      setFilters(prev => ({
        ...prev,
        page: (prev.page || 1) + 1,
      }));
    }
  }, [hasMore, loading]);

  // Get single product
  const getProduct = useCallback(async (id: string): Promise<Product | null> => {
    try {
      const response = await fetch(`/api/products/${id}`, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        return await response.json();
      }
      return null;
    } catch (err) {
      console.error('Error fetching product:', err);
      return null;
    }
  }, []);

  // Fetch when filters change
  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return {
    products,
    loading,
    error,
    total,
    page,
    totalPages,
    hasMore,
    filters,
    setFilters: updateFilters,
    resetFilters,
    loadMore,
    refresh: fetchProducts,
    getProduct,
  };
}
// src/hooks/useProduct.ts
'use client';

import { useState, useEffect } from 'react';
import { Product } from '@/types/product';

export function useProduct(productId: string) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) {
      setError('Product ID is required');
      setLoading(false);
      return;
    }

    const fetchProduct = async () => {
      setLoading(true);
      setError(null);

      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
        const url = `${API_URL}/api/customer/products/${productId}`;
        console.log('📦 Fetching product:', url);

        const response = await fetch(url);

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('Product not found');
          }
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        const formattedProduct: Product = {
          product_id: String(data.product_id || data.id || data._id),
          product_name: data.product_name || data.name || 'Unnamed Product',
          price: Number(data.price) || 0,
          originalPrice: data.original_price || data.originalPrice || Math.round(Number(data.price) * 1.5),
          discount_percent: data.discount || data.discount_percent || 0,
          image_url: data.image_url || data.image || '',
          category_name: data.category_name || data.category || 'Uncategorized',
          sales_count: data.sales_count || data.salesCount || 0,
          rating: data.rating || 0,
          reviews_count: data.reviews_count || data.reviews || 0,
          stock_quantity: data.stock_quantity || data.stock || 0,
          description: data.description || '',
        };

        setProduct(formattedProduct);
        console.log('✅ Product loaded:', formattedProduct.product_name);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load product';
        console.error('❌ Error fetching product:', errorMessage);
        setError(errorMessage);
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [productId]);

  return { product, loading, error };
}
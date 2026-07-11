// src/types/review.ts
import { Timestamps } from './common';  // ← ADD THIS IMPORT

export interface Review {
  review_id: number;
  customer_id: number;
  variant_id: number;
  rating: number;
  comment: string;
  review_date: string;
  customer_name?: string;
  username?: string;
}

export interface ReviewWithProduct extends Review {
  product_name: string;
  image_url: string;
}

export interface ReviewSummary {
  total: number;
  average: number;
  distribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
}

export interface CreateReviewRequest {
  variant_id: number;
  rating: number;
  comment?: string;
}

export interface UpdateReviewRequest {
  rating: number;
  comment?: string;
}

export interface ReviewFilters {
  variant_id?: number;
  customer_id?: number;
  rating?: number;
  limit?: number;
  offset?: number;
}
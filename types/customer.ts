// src/types/customer.ts
export interface Customer {
  id: string;
  customer_name: string;
  email: string;
  phone?: string;
  phone_number?: string;  // ← Add for admin compatibility
  address?: string;
  profile_image?: string;
  username?: string;       // ← Add for admin
  skin_type?: string;      // ← Add for admin
  allergies?: string;      // ← Add for admin
  status?: CustomerStatus; // ← Add for admin
  order_count?: number;    // ← Add for admin
  total_spent?: number;    // ← Add for admin
  customer_id?: number | string; // ← Add for admin
  created_at?: Date | string;
  updated_at?: Date | string;
}

export type CustomerStatus = 'active' | 'inactive' | 'new' | 'vip' | 'blocked';

export interface CustomerAuth {
  id: string;
  email: string;
  password: string;
  customer_id: string;
  username?: string;
  created_at?: Date;
}

export interface CustomerSession {
  id: string;
  customer_id: string;
  token: string;
  expires_at: Date;
  created_at: Date;
}

export interface CustomerLoginRequest {
  email: string;
  password: string;
}

export interface CustomerRegisterRequest {
  customer_name: string;
  email: string;
  password: string;
  phone?: string;
  address?: string;
}

export interface CustomerAuthResponse {
  success: boolean;
  token?: string;
  customer?: Customer;
  message?: string;
}

export interface CustomerProfileUpdate {
  customer_name?: string;
  phone?: string;
  address?: string;
  profile_image?: string;
}
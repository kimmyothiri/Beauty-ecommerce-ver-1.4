// User-related types

import { Product } from "./product";
import { Timestamps, ContactInfo, Status } from './common';

export interface User {
  user_id: number;
  username: string;
  email: string;
  customer_name: string;
  phone_number?: string;
  address?: string;
  skin_type?: string;
  allergies?: string;
  status?: string;
  last_login?: string;
}

export interface SkinProfile {
  skin_type: 'dry' | 'oily' | 'combination' | 'normal' | 'sensitive' | '';
  allergies: string;
  tips?: string[];
}

export interface SkinRecommendation {
  skin_type: string;
  title: string;
  description: string;
  icon: string;
  tips: string[];
  products: Product[];
}

// Form Types
export interface LoginFormData {
  username: string;
  password: string;
}

export interface RegisterFormData {
  username: string;
  password: string;
  confirm_password: string;
  customer_name: string;
  email: string;
  phone_number: string;
  address: string;
  skin_type: string;
  allergies: string;
}

export interface ProfileFormData {
  customer_name: string;
  email: string;
  phone_number: string;
  address: string;
  skin_type: string;
  allergies: string;
}

export interface PasswordChangeData {
  current_password: string;
  new_password: string;
  confirm_password: string;
}


export interface UserProfile {
  user_id: number;
  username: string;
  email: string;
  status: Status;
  last_login: string | null;
  customer_id: number;
  customer_name: string;
  address: string;
  phone_number: string;
  skin_type: string;
  allergies: string;
}

export interface AuthRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  user: {
    user_id: number;
    username: string;
    email: string;
    customer_name?: string;
    customer_id?: number;
  };
}

export interface RegisterRequest {
  username: string;
  password: string;
  email: string;
  customer_name: string;
  phone_number?: string;
  address?: string;
}
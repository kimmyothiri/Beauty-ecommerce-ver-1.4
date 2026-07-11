import { api } from '../../config/api';
import type { 
  LoginFormData, 
  RegisterFormData, 
  User, 
  ApiResponse,
  ProfileFormData 
} from '../../types';

export interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
}

export const authApi = {
  // Customer Auth
  customerLogin: (data: LoginFormData) =>
    api.post<ApiResponse<AuthResponse>>('/customer/login', data),

  customerRegister: (data: RegisterFormData) =>
    api.post<ApiResponse<AuthResponse>>('/customer/register', data),

  getProfile: (token: string) =>
    api.get<ApiResponse<User>>('/customer/profile', token),

  updateProfile: (token: string, data: ProfileFormData) =>
    api.put<ApiResponse<User>>('/customer/profile', data, token),

  // Admin Auth
  adminLogin: (data: { email: string; password: string }) =>
    api.post<{ success: boolean; token: string; admin: { id: number; name: string; email: string } }>('/admin/login', data),
};
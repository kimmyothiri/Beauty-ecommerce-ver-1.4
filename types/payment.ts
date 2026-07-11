// src/types/payment.ts
import { PaymentStatus } from './common';  // ← ADD THIS IMPORT

export interface PaymentMethod {
  id: number;
  method_name: string;
  account_name: string;
  account_number: string;
  phone_number: string;
  qr_code_url: string;
  instructions: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  payment_id: number;
  order_id: number;
  payment_method: string;
  amount_paid: number;
  payment_date: string;
  payment_status: PaymentStatus;  // ← Now PaymentStatus is defined
  transaction_id: string;
  created_at: string;
}

export interface CreatePaymentMethodRequest {
  method_name: string;
  account_name: string;
  account_number: string;
  phone_number?: string;
  qr_code_url?: string;
  instructions?: string;
  display_order?: number;
  is_active?: boolean;
}

export interface UpdatePaymentMethodRequest extends Partial<CreatePaymentMethodRequest> {
  id: number;
}

export interface PaymentStats {
  today: { revenue: number; orders: number };
  thisWeek: { revenue: number; orders: number };
  thisMonth: { revenue: number; orders: number };
  pending: number;
  paymentMethods: {
    method: string;
    count: number;
    total: number;
  }[];
  recentPayments: {
    order_id: number;
    customer_name: string;
    amount: number;
    method: string;
    date: string;
    status: PaymentStatus;
  }[];
}
// app/providers/index.tsx

'use client';

import { AuthProvider } from '@/app/context/AuthContext';
import { CartProvider } from '@/components/layout/CartProvider';
import { ReactNode } from 'react';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <AuthProvider>
      <CartProvider>
        {children}
      </CartProvider>
    </AuthProvider>
  );
}
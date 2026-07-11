// app/customer/layout.tsx
'use client';

import { CartProvider } from '@/components/layout/CartProvider';
import { AuthProvider } from '@/app/context/AuthContext';
import Header from '@/components/customer/Header';
import Footer from '@/components/customer/Footer';

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <CartProvider>
        {/* Flex layout container to ensure footer sticks to bottom if content is short */}
        <div className="flex flex-col min-h-screen">
          <Header />
          
          <main className="pt-20 grow">
            {children}
          </main>
          
          {/* Moved inside the tree! */}
          <Footer />
        </div>
      </CartProvider>
    </AuthProvider>
  );
}
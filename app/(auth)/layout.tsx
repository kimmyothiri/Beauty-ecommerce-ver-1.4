// app/auth/layout.tsx (သို့) app/(auth)/layout.tsx

'use client';

import { Providers } from '@/app/providers';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <div className="min-h-screen bg-slate-50">
        <main>
          {children}
        </main>
      </div>
    </Providers>
  );
}
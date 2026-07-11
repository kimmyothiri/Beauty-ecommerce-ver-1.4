// app/layout.tsx (Root layout without CartProvider)
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { BrandProvider } from './context/BrandContext';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Beauty E-Commerce',
  description: 'Your one-stop beauty shop',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <BrandProvider>
          {children}
        </BrandProvider>
      </body>
    </html>
  );
}
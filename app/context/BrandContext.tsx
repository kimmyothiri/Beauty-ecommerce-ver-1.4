'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface BrandContextType {
  brand: string;
  setBrand: (brand: string) => void;
  isBeautyGlow: boolean;
  isAuraBeauty: boolean;
}

const BrandContext = createContext<BrandContextType | undefined>(undefined);

export function BrandProvider({ children }: { children: ReactNode }) {
  const [brand, setBrand] = useState<string>('beauty-glow');

  useEffect(() => {
    const savedBrand = localStorage.getItem('selectedBrand');
    if (savedBrand) {
      setBrand(savedBrand);
    }
  }, []);

  const isBeautyGlow = brand === 'beauty-glow';
  const isAuraBeauty = brand === 'aura-beauty';

  return (
    <BrandContext.Provider value={{ brand, setBrand, isBeautyGlow, isAuraBeauty }}>
      {children}
    </BrandContext.Provider>
  );
}

export function useBrand() {
  const context = useContext(BrandContext);
  if (context === undefined) {
    throw new Error('useBrand must be used within a BrandProvider');
  }
  return context;
}
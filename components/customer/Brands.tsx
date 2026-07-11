'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface Brand {
  brand_id: number;
  brand_name: string;
  description: string;
  is_active?: boolean;
  logo_url?: string;
  product_count?: number;
  created_at?: string;
}

interface BrandsProps {
  limit?: number;
  showCount?: boolean;
  showDescription?: boolean;
  className?: string;
  layout?: 'grid' | 'list' | 'carousel';
  onBrandClick?: (brandId: number) => void;
}

export default function Brands({ 
  limit = 0, 
  showCount = false,
  showDescription = false,
  className = '',
  layout = 'grid',
  onBrandClick
}: BrandsProps) {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchBrands();
  }, []);

  const fetchBrands = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/customer/brands');
      
      if (!response.ok) {
        throw new Error(`Failed to fetch brands: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('🏷️ Brands data:', data);
      
      // Handle different response formats
      let brandsList: Brand[] = [];
      if (Array.isArray(data)) {
        brandsList = data;
      } else if (data.success && Array.isArray(data.brands)) {
        brandsList = data.brands;
      } else if (data.brands && Array.isArray(data.brands)) {
        brandsList = data.brands;
      } else {
        brandsList = [];
      }
      
      // Filter only active brands
      brandsList = brandsList.filter(brand => brand.is_active !== false);
      
      setBrands(limit > 0 ? brandsList.slice(0, limit) : brandsList);
    } catch (err) {
      console.error('Error fetching brands:', err);
      setError('Failed to load brands');
    } finally {
      setLoading(false);
    }
  };

  const handleBrandClick = (brandId: number) => {
    if (onBrandClick) {
      onBrandClick(brandId);
    } else {
      router.push(`/brands/${brandId}`);
    }
  };

  // Loading skeleton
  if (loading) {
    if (layout === 'list') {
      return (
        <div className={`space-y-2 ${className}`}>
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-200 rounded-lg h-16"></div>
            </div>
          ))}
        </div>
      );
    }
    
    return (
      <div className={`grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 ${className}`}>
        {[...Array(6)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="bg-gray-200 rounded-lg h-24"></div>
            <div className="mt-2 bg-gray-200 h-4 rounded w-3/4 mx-auto"></div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-500 mb-2">⚠️ {error}</div>
        <button 
          onClick={fetchBrands}
          className="text-blue-500 hover:underline text-sm"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (brands.length === 0) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <p className="text-gray-500">No brands available</p>
      </div>
    );
  }

  // List layout
  if (layout === 'list') {
    return (
      <div className={`space-y-3 ${className}`}>
        {brands.map((brand) => (
          <div
            key={brand.brand_id}
            onClick={() => handleBrandClick(brand.brand_id)}
            className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm hover:shadow-md cursor-pointer transition-all duration-200 hover:border-blue-500 border border-transparent"
          >
            <div className="flex items-center gap-4 flex-1 min-w-0">
              {/* Brand Logo/Icon */}
              <div className="flex-shrink-0 w-12 h-12 bg-gray-50 rounded-lg flex items-center justify-center">
                {brand.logo_url ? (
                  <img
                    src={brand.logo_url}
                    alt={brand.brand_name}
                    className="w-10 h-10 object-contain"
                  />
                ) : (
                  <span className="text-2xl">🏷️</span>
                )}
              </div>
              
              {/* Brand Info */}
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-gray-900 truncate">
                  {brand.brand_name}
                </h3>
                {showDescription && brand.description && (
                  <p className="text-sm text-gray-500 truncate">
                    {brand.description}
                  </p>
                )}
              </div>
            </div>
            
            {/* Product Count */}
            {showCount && brand.product_count !== undefined && (
              <span className="text-sm text-gray-400 flex-shrink-0 ml-4">
                {brand.product_count} products
              </span>
            )}
            
            {/* Arrow */}
            <span className="text-gray-400 ml-2">→</span>
          </div>
        ))}
      </div>
    );
  }

  // Grid layout (default)
  return (
    <div className={`grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 ${className}`}>
      {brands.map((brand) => (
        <div
          key={brand.brand_id}
          onClick={() => handleBrandClick(brand.brand_id)}
          className="bg-white rounded-lg shadow-md p-4 text-center cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-1"
        >
          {/* Brand Logo/Icon */}
          <div className="flex items-center justify-center h-16 mb-3">
            {brand.logo_url ? (
              <img
                src={brand.logo_url}
                alt={brand.brand_name}
                className="max-h-16 max-w-full object-contain"
              />
            ) : (
              <div className="text-4xl">🏷️</div>
            )}
          </div>
          
          {/* Brand Name */}
          <h3 className="text-sm font-medium text-gray-900 truncate">
            {brand.brand_name}
          </h3>
          
          {/* Description */}
          {showDescription && brand.description && (
            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
              {brand.description}
            </p>
          )}
          
          {/* Product Count */}
          {showCount && brand.product_count !== undefined && (
            <p className="text-xs text-gray-400 mt-2">
              {brand.product_count} products
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
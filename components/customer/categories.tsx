'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface Category {
  category_id: number;
  category_name: string;
  description: string;
  is_active?: boolean;
  product_count?: number;
  image_url?: string;
  created_at?: string;
}

interface CategoriesProps {
  limit?: number;
  showCount?: boolean;
  showDescription?: boolean;
  className?: string;
  onCategoryClick?: (categoryId: number) => void;
}

export default function Categories({ 
  limit = 0, 
  showCount = false,
  showDescription = false,
  className = '',
  onCategoryClick
}: CategoriesProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/customer/categories');
      
      if (!response.ok) {
        throw new Error(`Failed to fetch categories: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('📦 Categories data:', data);
      
      // Handle different response formats
      let categoriesList: Category[] = [];
      if (Array.isArray(data)) {
        categoriesList = data;
      } else if (data.success && Array.isArray(data.categories)) {
        categoriesList = data.categories;
      } else if (data.categories && Array.isArray(data.categories)) {
        categoriesList = data.categories;
      } else {
        categoriesList = [];
      }
      
      // Filter only active categories
      categoriesList = categoriesList.filter(cat => cat.is_active !== false);
      
      setCategories(limit > 0 ? categoriesList.slice(0, limit) : categoriesList);
    } catch (err) {
      console.error('Error fetching categories:', err);
      setError('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryClick = (categoryId: number) => {
    if (onCategoryClick) {
      onCategoryClick(categoryId);
    } else {
      router.push(`/categories/${categoryId}`);
    }
  };

  if (loading) {
    return (
      <div className={`grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 ${className}`}>
        {[...Array(6)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="bg-gray-200 rounded-lg h-32"></div>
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
          onClick={fetchCategories}
          className="text-blue-500 hover:underline text-sm"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <p className="text-gray-500">No categories available</p>
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 ${className}`}>
      {categories.map((category) => (
        <div
          key={category.category_id}
          onClick={() => handleCategoryClick(category.category_id)}
          className="cursor-pointer group"
        >
          <div className="bg-white rounded-lg shadow-md overflow-hidden transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
            {/* Category Image/Icon */}
            <div className="relative h-32 bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
              {category.image_url ? (
                <img
                  src={category.image_url}
                  alt={category.category_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-5xl opacity-50 group-hover:opacity-100 transition-opacity">
                  📁
                </div>
              )}
            </div>
            
            {/* Category Info */}
            <div className="p-3 text-center">
              <h3 className="text-sm font-medium text-gray-900 truncate">
                {category.category_name}
              </h3>
              
              {showDescription && category.description && (
                <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                  {category.description}
                </p>
              )}
              
              {showCount && category.product_count !== undefined && (
                <p className="text-xs text-gray-400 mt-1">
                  {category.product_count} products
                </p>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
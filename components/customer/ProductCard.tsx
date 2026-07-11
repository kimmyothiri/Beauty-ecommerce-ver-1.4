// components/customer/ProductCard.tsx

'use client';

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { FiShoppingCart, FiHeart } from 'react-icons/fi';
import { useCart } from '@/components/layout/CartProvider';
import { Badge } from '@/components/shared';

// ✅ Helper functions
const getProductPrice = (item: any): { display: string; value: number; hasVariations: boolean } => {
  if (item.variations && item.variations.length > 0) {
    const prices = item.variations
      .map((v: any) => {
        const price = typeof v.price === 'string' ? parseFloat(v.price) : Number(v.price);
        return price;
      })
      .filter((p: number) => !isNaN(p) && p > 0);
    
    if (prices.length > 0) {
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      
      if (minPrice === maxPrice) {
        return {
          display: `$${minPrice.toFixed(2)}`,
          value: minPrice,
          hasVariations: true
        };
      } else {
        return {
          display: `$${minPrice.toFixed(2)} - $${maxPrice.toFixed(2)}`,
          value: minPrice,
          hasVariations: true
        };
      }
    }
  }
  
  const mainPrice = typeof item.price === 'string' ? parseFloat(item.price) : Number(item.price);
  if (!isNaN(mainPrice) && mainPrice > 0) {
    return {
      display: `$${mainPrice.toFixed(2)}`,
      value: mainPrice,
      hasVariations: false
    };
  }
  
  return {
    display: 'Price N/A',
    value: 0,
    hasVariations: false
  };
};

const getMinPrice = (item: any): number => {
  if (item.variations && item.variations.length > 0) {
    const prices = item.variations
      .map((v: any) => {
        const price = typeof v.price === 'string' ? parseFloat(v.price) : Number(v.price);
        return price;
      })
      .filter((p: number) => !isNaN(p) && p > 0);
    
    if (prices.length > 0) {
      return Math.min(...prices);
    }
  }
  
  const mainPrice = typeof item.price === 'string' ? parseFloat(item.price) : Number(item.price);
  if (!isNaN(mainPrice) && mainPrice > 0) {
    return mainPrice;
  }
  
  return 0;
};

// ✅ ProductCard Component
export default function ProductCard({ product, onCartAdded }: { product: any; onCartAdded?: () => void }) {
  const router = useRouter();
  const { addToCart } = useCart();  // ✅ useCart ကိုသုံးပါ

  const handleProductClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('customer_token');
    if (!token) {
      router.push(`/login?redirect=/customer/products/${product.product_id || product.id}`);
      return;
    }
    router.push(`/customer/products/${product.product_id || product.id}`);
  };

  // ✅ Add to cart - product_id နဲ့ variantId (null) ကိုပို့ပါ
  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault(); 
    e.stopPropagation();
    
    const minPrice = getMinPrice(product);
    if (!minPrice || minPrice <= 0) {
      alert('This product has no price set. Please contact admin. 📢');
      return;
    }
    
    const success = await addToCart(product.product_id || product.id, 1, null);
    if (success) {
      alert('Product added to cart! 🛒');
      if (onCartAdded) onCartAdded();
    }
  };

  const name = product.product_name || product.name || 'Beauty Product';
  const image = product.image_url;
  const brand = product.brand_name || 'Brand';
  const variationCount = product.variations?.length || 0;

  const priceInfo = getProductPrice(product);
  const hasValidPrice = priceInfo.value > 0;

  // Random discount for flash sale look (20-50%)
  const discount = Math.floor(Math.random() * 30) + 20;
  const originalPrice = priceInfo.value * (1 + (discount / 100));

  return (
    <div 
      onClick={handleProductClick}
      className="group bg-white rounded-2xl p-4 border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col relative cursor-pointer"
    >
      {/* Discount Badge */}
      <div className="absolute top-4 left-4 z-10 bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
        -{discount}%
      </div>

      {/* Wishlist Button */}
      <button className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm shadow-sm flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-white transition">
        <FiHeart className="text-sm" />
      </button>

      {/* Product Image */}
      <div className="relative aspect-square bg-slate-50 rounded-xl overflow-hidden w-full mb-4">
        {image ? (
          <Image 
            src={image} 
            alt={name} 
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500" 
            loading="lazy"
            quality={80}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-300 text-4xl">💄</div>
        )}
        
        {/* Variation count badge */}
        {variationCount > 0 && (
          <div className="absolute bottom-2 left-2 bg-purple-500/90 text-white text-[8px] font-bold px-2 py-0.5 rounded-full">
            {variationCount} variants
          </div>
        )}
      </div>

      {/* Product Details */}
      <div className="flex flex-col flex-1">
        {/* Brand */}
        {brand && (
          <p className="text-[10px] text-pink-500 font-bold uppercase tracking-wider">
            {brand}
          </p>
        )}
        
        {/* Name */}
        <h3 className="text-slate-800 font-semibold text-sm leading-tight line-clamp-2 min-h-[40px] mt-1">
          {name}
        </h3>
        
        {/* Price */}
        <div className="flex items-center gap-2 mt-2">
          <span className="text-lg font-bold text-red-600">
            ${priceInfo.value.toFixed(2)}
          </span>
          <span className="text-sm text-slate-400 line-through">
            ${originalPrice.toFixed(2)}
          </span>
        </div>

        {/* Add to Cart Button */}
        <button 
          onClick={handleAddToCart}
          className={`w-full mt-3 py-2.5 rounded-xl text-white text-sm font-bold transition-all ${
            hasValidPrice 
              ? 'bg-gradient-to-r from-pink-500 to-purple-500 hover:shadow-md hover:scale-[1.02] active:scale-95' 
              : 'bg-gray-300 cursor-not-allowed'
          }`}
          disabled={!hasValidPrice}
        >
          <FiShoppingCart className="inline mr-2 text-sm" />
          Add to Cart
        </button>
      </div>
    </div>
  );
}
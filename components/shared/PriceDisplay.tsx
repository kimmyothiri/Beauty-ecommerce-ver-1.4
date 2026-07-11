// components/shared/PriceDisplay.tsx

'use client';

interface PriceDisplayProps {
  price: number;
  originalPrice?: number;
  discount?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showRange?: boolean;
  maxPrice?: number;
  className?: string;
}

const sizeClasses = {
  xs: 'text-xs',
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-xl',
  xl: 'text-2xl'
};

const priceSizeClasses = {
  xs: 'text-xs font-bold',
  sm: 'text-sm font-bold',
  md: 'text-base font-bold',
  lg: 'text-xl font-bold',
  xl: 'text-2xl font-bold'
};

export default function PriceDisplay({
  price,
  originalPrice,
  discount,
  size = 'md',
  showRange = false,
  maxPrice,
  className = ''
}: PriceDisplayProps) {
  const hasDiscount = (discount && discount > 0) || (originalPrice && originalPrice > price);

  let displayPrice = `$${price.toFixed(2)}`;
  if (showRange && maxPrice && maxPrice > price) {
    displayPrice = `$${price.toFixed(2)} - $${maxPrice.toFixed(2)}`;
  }

  const discountPercent = discount || 
    (originalPrice && originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0);

  return (
    <div className={`flex flex-col ${className}`}>
      <div className="flex items-center gap-2 flex-wrap">
        <span className={`${priceSizeClasses[size]} ${hasDiscount ? 'text-red-600' : 'text-slate-950'}`}>
          {displayPrice}
        </span>
        
        {originalPrice && originalPrice > price && (
          <span className={`${sizeClasses[size]} text-slate-400 line-through`}>
            ${originalPrice.toFixed(2)}
          </span>
        )}
        
        {hasDiscount && discountPercent > 0 && (
          <span className={`${sizeClasses[size]} bg-red-500 text-white px-1.5 py-0.5 rounded text-[10px] font-bold`}>
            -{discountPercent}%
          </span>
        )}
      </div>
      
      {hasDiscount && discountPercent > 0 && (
        <span className="text-[10px] text-green-600 font-medium">
          Save ${(originalPrice! - price).toFixed(2)}
        </span>
      )}
    </div>
  );
}
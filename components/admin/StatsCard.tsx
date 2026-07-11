import React from 'react';
import { formatPriceShort, formatPrice, formatNumber } from '@/utils/currency';

interface StatsCardProps {
  title: string;
  value: number | string;
  icon?: string;
  color?: string;
  subtitle?: string;
  borderColor?: string;
  currency?: boolean;      // true ဆိုရင် currency format
  compact?: boolean;       // true ဆိုရင် short format (ဥပမာ - 1.5M K)
  format?: 'number' | 'currency' | 'currency-short' | 'auto';
}

export default function StatsCard({ 
  title, 
  value, 
  icon, 
  color = '#3498db', 
  subtitle, 
  borderColor = color,
  currency = false,
  compact = false,
  format = 'auto'
}: StatsCardProps) {
  
  // ✅ Format the value based on props
  const formatValue = (val: number | string): string => {
    if (typeof val === 'string') return val;
    if (isNaN(val) || val === undefined || val === null) return '0';
    
    // If format is explicitly set
    if (format === 'number') {
      return formatNumber(val);
    }
    if (format === 'currency') {
      return formatPrice(val);
    }
    if (format === 'currency-short') {
      return formatPriceShort(val);
    }
    
    // Auto format: if currency is true
    if (currency) {
      return compact ? formatPriceShort(val) : formatPrice(val);
    }
    
    // Default: number format
    return formatNumber(val);
  };

  const displayValue = formatValue(value);

  return (
    <div style={{
      backgroundColor: 'white',
      padding: '20px',
      borderRadius: '12px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
      borderLeft: `4px solid ${borderColor}`
    }}>
      <p style={{ color: '#666', fontSize: '12px', marginBottom: '5px' }}>
        {icon} {title}
      </p>
      <h3 style={{ fontSize: '24px', margin: 0, color: color }}>
        {displayValue}
      </h3>
      {subtitle && <p style={{ fontSize: '11px', color: '#999', marginTop: '5px' }}>{subtitle}</p>}
    </div>
  );
}
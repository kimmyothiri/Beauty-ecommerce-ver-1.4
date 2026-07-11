import React from 'react';

interface StatusBadgeProps {
  status: string;
  type?: 'order' | 'payment' | 'stock' | 'customer' | 'product';
}

interface StatusConfig {
  bg: string;
  text: string;
  label: string;
}

const statusConfig: Record<string, Record<string, StatusConfig>> = {
  order: {
    pending: { bg: '#fff3cd', text: '#856404', label: '⏳ Pending' },
    processing: { bg: '#cce5ff', text: '#004085', label: '🔄 Processing' },
    shipped: { bg: '#d4edda', text: '#155724', label: '📦 Shipped' },
    delivered: { bg: '#d4edda', text: '#155724', label: '✅ Delivered' },
    cancelled: { bg: '#f8d7da', text: '#721c24', label: '❌ Cancelled' }
  },
  payment: {
    paid: { bg: '#d4edda', text: '#155724', label: '✅ Paid' },
    pending: { bg: '#fff3cd', text: '#856404', label: '⏳ Pending' },
    failed: { bg: '#f8d7da', text: '#721c24', label: '❌ Failed' }
  },
  stock: {
    in_stock: { bg: '#d4edda', text: '#155724', label: '✅ In Stock' },
    low_stock: { bg: '#fff3cd', text: '#856404', label: '⚠️ Low Stock' },
    out_of_stock: { bg: '#f8d7da', text: '#721c24', label: '❌ Out of Stock' }
  },
  customer: {
    active: { bg: '#d4edda', text: '#155724', label: '🟢 Active' },
    inactive: { bg: '#f8d7da', text: '#721c24', label: '🔴 Inactive' },
    new: { bg: '#cce5ff', text: '#004085', label: '🔵 New' },
    vip: { bg: '#fff3cd', text: '#856404', label: '⭐ VIP' }
  },
  product: {
    active: { bg: '#d4edda', text: '#155724', label: '✅ Active' },
    inactive: { bg: '#f8d7da', text: '#721c24', label: '❌ Inactive' }
  }
};

const defaultConfig: StatusConfig = { 
  bg: '#f0f0f0', 
  text: '#666', 
  label: 'Unknown' 
};

export default function StatusBadge({ status, type = 'order' }: StatusBadgeProps) {
  // Safe access with fallback using type-safe approach
  const config = statusConfig[type]?.[status] || defaultConfig;

  return (
    <span style={{
      padding: '4px 12px',
      borderRadius: '20px',
      fontSize: '12px',
      fontWeight: '500',
      backgroundColor: config.bg,
      color: config.text,
      display: 'inline-flex',
      alignItems: 'center',
      gap: '4px'
    }}>
      {config.label}
    </span>
  );
}
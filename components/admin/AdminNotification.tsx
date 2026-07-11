// src/components/admin/AdminNotification.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';

export default function AdminNotification() {
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchPendingOrders = async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;

    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/admin/orders/pending', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await res.json();
      
      if (data.success) {
        const pendingOrders = data.orders?.filter((o: any) => o.status === 'pending') || [];
        setPendingCount(pendingOrders.length);
      }
    } catch (error) {
      console.error('Error fetching pending orders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingOrders();
    const interval = setInterval(fetchPendingOrders, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Link
      href="/admin/orders"
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '8px',
        borderRadius: '50%',
        background: 'transparent',
        border: 'none',
        cursor: 'pointer',
        textDecoration: 'none',
        transition: 'background 0.2s'
      }}
      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(0,0,0,0.05)'}
      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
    >
      <Bell size={22} color="#4a6b6e" />
      
      {pendingCount > 0 && (
        <span style={{
          position: 'absolute',
          top: '2px',
          right: '2px',
          background: '#e74c3c',
          color: 'white',
          fontSize: '10px',
          fontWeight: 'bold',
          padding: '2px 7px',
          borderRadius: '50%',
          minWidth: '20px',
          height: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '2px solid white',
          boxShadow: '0 2px 8px rgba(231, 76, 60, 0.3)'
        }}>
          {pendingCount}
        </span>
      )}
    </Link>
  );
}
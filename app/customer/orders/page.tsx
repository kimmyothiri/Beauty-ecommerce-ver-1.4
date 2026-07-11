// app/customer/orders/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Order {
  order_id: number;
  order_date: string;
  total_amount: number;
  order_status: string;
  payment_status: string;
  items: any[];
}

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('customerToken');
    if (!token) {
      router.push('/customer/login');
      return;
    }
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    const token = localStorage.getItem('customerToken');
    try {
      const res = await fetch('http://localhost:5000/api/customer/orders', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'MMK',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: '#fff3cd',
      processing: '#cce5ff',
      shipped: '#d4edda',
      delivered: '#d4edda',
      cancelled: '#f8d7da',
      completed: '#d4edda'
    };
    return colors[status?.toLowerCase()] || '#fff3cd';
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '60vh',
        backgroundColor: '#fdf6f0'
      }}>
        <div>Loading your orders...</div>
      </div>
    );
  }

  return (
    <div style={{
      maxWidth: '1000px',
      margin: '0 auto',
      padding: '40px 20px',
      backgroundColor: '#fdf6f0',
      minHeight: '100vh'
    }}>
      <h1 style={{
        fontSize: '28px',
        marginBottom: '10px',
        color: '#333'
      }}>
        My Orders 📦
      </h1>
      <p style={{ color: '#666', marginBottom: '30px' }}>
        View your order history and track shipments
      </p>

      {orders.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px',
          backgroundColor: 'white',
          borderRadius: '15px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
        }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>🛍️</div>
          <h2 style={{ marginBottom: '10px' }}>No orders yet</h2>
          <p style={{ color: '#666', marginBottom: '20px' }}>
            Looks like you haven't placed any orders.
          </p>
          <Link href="/customer/products" style={{
            display: 'inline-block',
            padding: '12px 30px',
            background: 'linear-gradient(135deg, #cda38b 0%, #b5836a 100%)',
            color: 'white',
            textDecoration: 'none',
            borderRadius: '25px'
          }}>
            Start Shopping
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {orders.map((order) => (
            <div
              key={order.order_id}
              style={{
                backgroundColor: 'white',
                borderRadius: '12px',
                padding: '20px',
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '15px',
                paddingBottom: '15px',
                borderBottom: '1px solid #f0f0f0'
              }}>
                <div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap'
                  }}>
                    <span style={{ fontWeight: 'bold', fontSize: '16px' }}>
                      Order #{order.order_id}
                    </span>
                    <span style={{
                      background: getStatusBadge(order.order_status),
                      padding: '4px 12px',
                      borderRadius: '20px',
                      fontSize: '12px',
                      fontWeight: '500'
                    }}>
                      {order.order_status?.charAt(0).toUpperCase() + order.order_status?.slice(1) || 'Pending'}
                    </span>
                  </div>
                  <div style={{ fontSize: '13px', color: '#999', marginTop: '5px' }}>
                    {new Date(order.order_date).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{
                    fontSize: '22px',
                    fontWeight: 'bold',
                    color: '#b5836a'
                  }}>
                    {formatPrice(order.total_amount)}
                  </div>
                  <div style={{ fontSize: '12px', color: '#999' }}>
                    {order.items?.length || 0} items
                  </div>
                </div>
              </div>

              <div style={{
                marginTop: '15px',
                display: 'flex',
                gap: '10px',
                flexWrap: 'wrap'
              }}>
                <Link
                  href={`/customer/order-confirmation/${order.order_id}`}
                  style={{
                    padding: '8px 20px',
                    background: '#cda38b',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    textDecoration: 'none'
                  }}
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
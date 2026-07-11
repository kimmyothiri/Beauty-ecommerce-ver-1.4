// app/customer/order-confirmation/[orderId]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface OrderItem {
  order_item_id: number;
  product_name: string;
  quantity: number;
  subtotal: number;
  image_url?: string;
}

interface Order {
  order_id: number;
  order_date: string;
  total_amount: number;
  order_status: string;
  payment_status: string;
  payment_method: string;
  shipping_address: string;
  transaction_id?: string;
  items: OrderItem[];
}

export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (orderId) {
      fetchOrder();
    }
  }, [orderId]);

  const fetchOrder = async () => {
    const token = localStorage.getItem('customerToken');
    if (!token) {
      router.push('/customer/login');
      return;
    }

    try {
      const res = await fetch(`http://localhost:5000/api/customer/orders/${orderId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('Order not found');
        }
        throw new Error(`Error ${res.status}: ${res.statusText}`);
      }

      const data = await res.json();
      setOrder(data);
    } catch (error) {
      console.error('Error fetching order:', error);
      setError(error instanceof Error ? error.message : 'Failed to load order details');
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
    const config: Record<string, { bg: string; color: string; label: string }> = {
      pending: { bg: '#fff3cd', color: '#856404', label: '⏳ Pending' },
      processing: { bg: '#cce5ff', color: '#004085', label: '🔄 Processing' },
      shipped: { bg: '#d4edda', color: '#155724', label: '📦 Shipped' },
      delivered: { bg: '#d4edda', color: '#155724', label: '✅ Delivered' },
      cancelled: { bg: '#f8d7da', color: '#721c24', label: '❌ Cancelled' },
      completed: { bg: '#d4edda', color: '#155724', label: '✅ Completed' }
    };
    const style = config[status?.toLowerCase()] || config.pending;
    return (
      <span style={{
        padding: '4px 12px',
        borderRadius: '12px',
        fontSize: '12px',
        fontWeight: '500',
        backgroundColor: style.bg,
        color: style.color
      }}>
        {style.label}
      </span>
    );
  };

  const getPaymentStatusBadge = (status: string) => {
    const config: Record<string, { bg: string; color: string; label: string }> = {
      paid: { bg: '#d4edda', color: '#155724', label: '✅ Paid' },
      pending: { bg: '#fff3cd', color: '#856404', label: '⏳ Pending' },
      pending_verification: { bg: '#fff3cd', color: '#856404', label: '⏳ Pending Verification' },
      failed: { bg: '#f8d7da', color: '#721c24', label: '❌ Failed' },
      refunded: { bg: '#cce5ff', color: '#004085', label: '↩️ Refunded' }
    };
    const style = config[status?.toLowerCase()] || config.pending;
    return (
      <span style={{
        padding: '4px 12px',
        borderRadius: '12px',
        fontSize: '12px',
        fontWeight: '500',
        backgroundColor: style.bg,
        color: style.color
      }}>
        {style.label}
      </span>
    );
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '60vh',
        flexDirection: 'column',
        gap: '20px',
        backgroundColor: '#fdf6f0'
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          border: '3px solid #f3f3f3',
          borderTop: '3px solid #b5836a',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
        <p style={{ color: '#666' }}>Loading order details...</p>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div style={{
        maxWidth: '600px',
        margin: '80px auto',
        textAlign: 'center',
        padding: '40px',
        backgroundColor: '#fdf6f0'
      }}>
        <div style={{ fontSize: '64px', marginBottom: '20px' }}>😕</div>
        <h2 style={{ color: '#333' }}>Unable to Load Order</h2>
        <p style={{ color: '#666', marginBottom: '10px' }}>{error || 'Order not found'}</p>
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={fetchOrder}
            style={{
              padding: '12px 30px',
              background: 'linear-gradient(135deg, #cda38b 0%, #b5836a 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '25px',
              cursor: 'pointer'
            }}
          >
            Try Again
          </button>
          <Link href="/customer/orders" style={{
            display: 'inline-block',
            padding: '12px 30px',
            background: '#eee',
            color: '#333',
            textDecoration: 'none',
            borderRadius: '25px'
          }}>
            View All Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      maxWidth: '800px',
      margin: '0 auto',
      padding: '40px 20px',
      backgroundColor: '#fdf6f0',
      minHeight: '100vh'
    }}>
      {/* Success Header */}
      <div style={{
        textAlign: 'center',
        padding: '40px',
        background: 'white',
        borderRadius: '20px',
        marginBottom: '30px',
        boxShadow: '0 2px 15px rgba(0,0,0,0.05)'
      }}>
        <div style={{ fontSize: '64px', marginBottom: '15px' }}>🎉</div>
        <h1 style={{
          fontSize: '28px',
          marginBottom: '10px',
          color: '#333'
        }}>
          Order Placed Successfully!
        </h1>
        <p style={{ color: '#666', marginBottom: '5px' }}>
          Thank you for your order. We'll send you a confirmation email shortly.
        </p>
        <div style={{
          marginTop: '15px',
          padding: '10px 20px',
          background: '#cda38b',
          color: 'white',
          borderRadius: '10px',
          display: 'inline-block',
          fontSize: '18px',
          fontWeight: 'bold'
        }}>
          Order #{order.order_id}
        </div>
        <p style={{ marginTop: '10px', color: '#666', fontSize: '13px' }}>
          {new Date(order.order_date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </p>
      </div>

      {/* Order Status */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '15px',
        padding: '20px',
        marginBottom: '20px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '15px'
      }}>
        <div>
          <div style={{ fontSize: '12px', color: '#999' }}>Order Status</div>
          <div style={{ marginTop: '5px' }}>
            {getStatusBadge(order.order_status)}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '12px', color: '#999' }}>Payment Status</div>
          <div style={{ marginTop: '5px' }}>
            {getPaymentStatusBadge(order.payment_status)}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '12px', color: '#999' }}>Total Amount</div>
          <div style={{
            fontSize: '20px',
            fontWeight: 'bold',
            color: '#b5836a'
          }}>
            {formatPrice(order.total_amount)}
          </div>
        </div>
      </div>

      {/* Order Details */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '15px',
        padding: '25px',
        marginBottom: '20px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
      }}>
        <h2 style={{
          fontSize: '18px',
          marginBottom: '15px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <span>📍</span> Shipping Information
        </h2>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '15px'
        }}>
          <div>
            <div style={{ fontSize: '12px', color: '#999' }}>Shipping Address</div>
            <div style={{ fontSize: '14px', marginTop: '3px' }}>
              {order.shipping_address || 'Not provided'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: '#999' }}>Payment Method</div>
            <div style={{ fontSize: '14px', marginTop: '3px', textTransform: 'capitalize' }}>
              {order.payment_method?.replace('_', ' ') || 'N/A'}
            </div>
          </div>
          {order.transaction_id && (
            <div style={{ gridColumn: '1 / -1' }}>
              <div style={{ fontSize: '12px', color: '#999' }}>Transaction ID</div>
              <div style={{
                fontSize: '13px',
                marginTop: '3px',
                wordBreak: 'break-all',
                color: '#b5836a'
              }}>
                {order.transaction_id}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Order Items */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '15px',
        padding: '25px',
        marginBottom: '30px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
      }}>
        <h2 style={{
          fontSize: '18px',
          marginBottom: '15px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <span>📦</span> Order Items ({order.items?.length || 0})
        </h2>

        {order.items && order.items.map((item) => (
          <div
            key={item.order_item_id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '15px',
              padding: '10px 0',
              borderBottom: '1px solid #f5f5f5'
            }}
          >
            <div style={{
              width: '50px',
              height: '50px',
              backgroundColor: '#f8f8f8',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px'
            }}>
              {item.image_url ? (
                <img
                  src={item.image_url}
                  alt={item.product_name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    borderRadius: '8px'
                  }}
                />
              ) : (
                '💄'
              )}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '14px', fontWeight: '500' }}>
                {item.product_name || 'Product'}
              </div>
              <div style={{ fontSize: '12px', color: '#666' }}>
                Qty: {item.quantity}
              </div>
            </div>
            <div style={{
              fontSize: '14px',
              fontWeight: '600',
              color: '#b5836a'
            }}>
              {formatPrice(item.subtotal)}
            </div>
          </div>
        ))}

        <div style={{
          marginTop: '15px',
          paddingTop: '15px',
          borderTop: '2px solid #f0f0f0',
          display: 'flex',
          justifyContent: 'flex-end'
        }}>
          <div style={{ width: '200px' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '5px',
              fontSize: '14px'
            }}>
              <span style={{ color: '#666' }}>Subtotal:</span>
              <span>{formatPrice(order.total_amount * 0.95)}</span>
            </div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '5px',
              fontSize: '14px'
            }}>
              <span style={{ color: '#666' }}>Shipping:</span>
              <span>{formatPrice(order.total_amount * 0.05)}</span>
            </div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '18px',
              fontWeight: 'bold',
              borderTop: '1px solid #f0f0f0',
              paddingTop: '10px',
              marginTop: '5px'
            }}>
              <span>Total:</span>
              <span style={{ color: '#b5836a' }}>
                {formatPrice(order.total_amount)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{
        display: 'flex',
        gap: '15px',
        flexWrap: 'wrap',
        justifyContent: 'center'
      }}>
        <Link href="/customer/products" style={{
          padding: '12px 30px',
          background: 'linear-gradient(135deg, #cda38b 0%, #b5836a 100%)',
          color: 'white',
          textDecoration: 'none',
          borderRadius: '25px',
          fontWeight: '500',
          transition: 'transform 0.3s'
        }}>
          🛍️ Continue Shopping
        </Link>
        <Link href="/customer/orders" style={{
          padding: '12px 30px',
          background: 'none',
          border: '2px solid #b5836a',
          color: '#b5836a',
          textDecoration: 'none',
          borderRadius: '25px',
          fontWeight: '500',
          transition: 'all 0.3s'
        }}>
          📦 View All Orders
        </Link>
        <button
          onClick={() => window.print()}
          style={{
            padding: '12px 30px',
            background: '#f8f8f8',
            color: '#333',
            border: '1px solid #ddd',
            borderRadius: '25px',
            fontWeight: '500',
            cursor: 'pointer',
            transition: 'all 0.3s'
          }}
        >
          🖨️ Print Order
        </button>
      </div>
    </div>
  );
}
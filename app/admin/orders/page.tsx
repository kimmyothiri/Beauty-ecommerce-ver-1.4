'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  StatsCard, 
  DataTable, 
  SearchBar, 
  Modal, 
  StatusBadge, 
  ActionButtons 
} from '@/components/admin';
import { Button, Spinner } from '@/components/ui';
import type { Order, OrderItem, Status, PaymentStatus } from '@/types';

interface OrderWithCustomer extends Order {
  customer_name: string;
  email: string;
  phone_number: string;
  address: string;
}

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderWithCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<OrderWithCustomer | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [showScreenshot, setShowScreenshot] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin/login');
      return;
    }
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    const token = localStorage.getItem('adminToken');
    try {
      const res = await fetch('http://localhost:5000/api/admin/orders', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setOrders(data.orders || []);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: number, status: Status) => {
    const token = localStorage.getItem('adminToken');
    setProcessingId(orderId);
    try {
      const res = await fetch(`http://localhost:5000/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        await fetchOrders();
        alert('✅ Order status updated!');
      }
    } catch (error) {
      console.error('Error updating order:', error);
      alert('Failed to update order status');
    } finally {
      setProcessingId(null);
    }
  };

  const approvePayment = async (orderId: number) => {
    if (!confirm('✅ Confirm payment for this order?\n\nThe order will be marked as PAID and status will change to PROCESSING.')) return;

    const token = localStorage.getItem('adminToken');
    setProcessingId(orderId);
    try {
      const res = await fetch(`http://localhost:5000/api/admin/confirm-payment/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          transaction_id: `APPROVED-${Date.now()}`,
          verified_by: 'Admin'
        })
      });

      if (res.ok) {
        await fetchOrders();
        alert('✅ Payment approved! Order status updated to PROCESSING.');
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to approve payment');
      }
    } catch (error) {
      console.error('Error approving payment:', error);
      alert('Failed to approve payment');
    } finally {
      setProcessingId(null);
    }
  };

  const rejectPayment = async (orderId: number) => {
    if (!confirm('❌ Reject payment for this order?')) return;

    const token = localStorage.getItem('adminToken');
    try {
      const res = await fetch(`http://localhost:5000/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'cancelled' })
      });

      if (res.ok) {
        await fetch(`http://localhost:5000/api/admin/orders/${orderId}/payment`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ payment_status: 'failed' })
        });
        await fetchOrders();
        alert('❌ Payment rejected. Order cancelled.');
      }
    } catch (error) {
      console.error('Error rejecting payment:', error);
      alert('Failed to reject payment');
    }
  };

  const viewOrderDetails = async (orderId: number) => {
    const token = localStorage.getItem('adminToken');
    try {
      const res = await fetch(`http://localhost:5000/api/admin/orders/${orderId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setSelectedOrder(data.order);
        setShowModal(true);
      }
    } catch (error) {
      console.error('Error fetching order details:', error);
    }
  };

  const formatPrice = (amount: number) => {
    return `${amount?.toLocaleString() || 0} MMK`;
  };

  const pendingPayments = orders.filter(o => o.payment_status === 'pending').length;

  const filteredOrders = orders.filter(order => {
    if (filter !== 'all' && order.order_status !== filter) return false;
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      return order.customer_name?.toLowerCase().includes(search) ||
             order.order_id.toString().includes(search) ||
             order.email?.toLowerCase().includes(search);
    }
    return true;
  });

  const columns = [
    { key: 'order_id', header: 'Order ID', width: '80px' },
    { 
      key: 'customer_name', 
      header: 'Customer',
      render: (o: OrderWithCustomer) => (
        <div>
          <div style={{ fontWeight: '500' }}>{o.customer_name || 'Guest'}</div>
          <div style={{ fontSize: '12px', color: '#999' }}>{o.email}</div>
        </div>
      )
    },
    { 
      key: 'total_amount', 
      header: 'Amount',
      render: (o: OrderWithCustomer) => (
        <span style={{ fontWeight: 'bold', color: '#ff6b8b' }}>
          {formatPrice(o.total_amount)}
        </span>
      )
    },
    {
      key: 'payment_status',
      header: 'Payment',
      render: (o: OrderWithCustomer) => <StatusBadge status={o.payment_status} type="payment" />
    },
    {
      key: 'order_status',
      header: 'Status',
      render: (o: OrderWithCustomer) => <StatusBadge status={o.order_status} type="order" />
    },
    {
      key: 'screenshot',
      header: 'Screenshot',
      render: (o: OrderWithCustomer) => (
        o.screenshot_url ? (
          <Button 
            size="sm" 
            onClick={() => setShowScreenshot(o.screenshot_url!)}
            style={{ fontSize: '11px' }}
          >
            📷 View
          </Button>
        ) : (
          <span style={{ color: '#999', fontSize: '12px' }}>No image</span>
        )
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (o: OrderWithCustomer) => (
        <ActionButtons
          onView={() => viewOrderDetails(o.order_id)}
          onApprove={o.payment_status === 'pending' ? () => approvePayment(o.order_id) : undefined}
          onReject={o.payment_status === 'pending' ? () => rejectPayment(o.order_id) : undefined}
          customActions={o.payment_status !== 'pending' ? [
            {
              label: '🔄 Update',
              onClick: () => {
                const statuses: Status[] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
                // Show a select dropdown or use a simpler approach
                const newStatus = prompt(`Enter new status (${statuses.join(', ')}):`, o.order_status);
                if (newStatus && statuses.includes(newStatus as Status)) {
                  updateOrderStatus(o.order_id, newStatus as Status);
                }
              }
            }
          ] : []}
          loading={processingId === o.order_id}
        />
      )
    }
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <Spinner size={40} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '15px',
        marginBottom: '25px'
      }}>
        <div>
          <h1 style={{ fontSize: '24px', marginBottom: '5px', color: '#333' }}>🛒 Orders</h1>
          <p style={{ color: '#666' }}>Manage all customer orders and payments</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {pendingPayments > 0 && (
            <span style={{
              padding: '6px 16px',
              backgroundColor: '#fff3cd',
              color: '#856404',
              borderRadius: '20px',
              fontSize: '13px',
              fontWeight: '500'
            }}>
              ⚠️ {pendingPayments} pending payment{pendingPayments > 1 ? 's' : ''}
            </span>
          )}
          <Button variant="secondary" onClick={fetchOrders}>
            🔄 Refresh
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: '15px',
        marginBottom: '25px'
      }}>
        <StatsCard title="Total Orders" value={orders.length} icon="📦" color="#3498db" />
        <StatsCard 
          title="Pending" 
          value={orders.filter(o => o.order_status === 'pending').length} 
          icon="⏳" 
          color="#f39c12" 
        />
        <StatsCard 
          title="Processing" 
          value={orders.filter(o => o.order_status === 'processing').length} 
          icon="🔄" 
          color="#3498db" 
        />
        <StatsCard 
          title="Delivered" 
          value={orders.filter(o => o.order_status === 'delivered').length} 
          icon="✅" 
          color="#2ecc71" 
        />
      </div>

      {/* Search & Filters */}
      <SearchBar 
        value={searchTerm} 
        onChange={setSearchTerm} 
        placeholder="Search by order ID, customer, email..."
        onClear={() => setSearchTerm('')}
        filters={
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{
              padding: '10px 15px',
              border: '1px solid #ddd',
              borderRadius: '8px',
              fontSize: '14px',
              background: 'white'
            }}
          >
            <option value="all">All Orders</option>
            <option value="pending">⏳ Pending</option>
            <option value="processing">🔄 Processing</option>
            <option value="shipped">📦 Shipped</option>
            <option value="delivered">✅ Delivered</option>
            <option value="cancelled">❌ Cancelled</option>
          </select>
        }
      />

      {/* Data Table */}
      <DataTable 
        data={filteredOrders} 
        columns={columns} 
        emptyMessage={searchTerm ? 'No orders match your search' : 'No orders found'}
        rowStyle={(o: OrderWithCustomer) => ({
          backgroundColor: o.payment_status === 'pending' ? '#fffdf5' : 'white'
        })}
      />

      {/* Screenshot Modal */}
      <Modal isOpen={!!showScreenshot} onClose={() => setShowScreenshot(null)} title="Payment Screenshot" maxWidth="600px">
        {showScreenshot && (
          <div style={{ textAlign: 'center' }}>
            <img 
              src={showScreenshot} 
              alt="Payment Screenshot"
              style={{ 
                maxWidth: '100%',
                maxHeight: '70vh',
                objectFit: 'contain',
                borderRadius: '8px'
              }}
            />
            <div style={{ 
              marginTop: '10px',
              color: '#666',
              fontSize: '12px'
            }}>
              📸 Payment Proof
            </div>
          </div>
        )}
      </Modal>

      {/* Order Details Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={`Order #${selectedOrder?.order_id}`} maxWidth="700px">
        {selectedOrder && (
          <div>
            {/* Customer Info */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '15px',
              marginBottom: '20px',
              padding: '15px',
              backgroundColor: '#f8f9fa',
              borderRadius: '10px'
            }}>
              <div>
                <div style={{ fontSize: '12px', color: '#999' }}>Customer</div>
                <div style={{ fontWeight: '500' }}>{selectedOrder.customer_name || 'Guest'}</div>
                <div style={{ fontSize: '13px', color: '#666' }}>{selectedOrder.email}</div>
                <div style={{ fontSize: '13px', color: '#666' }}>{selectedOrder.phone_number}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#999' }}>Shipping Address</div>
                <div style={{ fontSize: '13px' }}>{selectedOrder.address || 'N/A'}</div>
              </div>
            </div>

            {/* Order Items */}
            <h3 style={{ marginBottom: '10px' }}>Order Items</h3>
            <div style={{ marginBottom: '20px' }}>
              {selectedOrder.items && selectedOrder.items.length > 0 ? (
                selectedOrder.items.map((item: OrderItem) => (
                  <div key={item.order_item_id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 0',
                    borderBottom: '1px solid #f0f0f0'
                  }}>
                    <div>
                      <span style={{ fontWeight: '500' }}>{item.product_name}</span>
                      <span style={{ fontSize: '12px', color: '#999', marginLeft: '10px' }}>
                        x{item.quantity}
                      </span>
                    </div>
                    <div style={{ color: '#ff6b8b', fontWeight: 'bold' }}>
                      {formatPrice(item.subtotal)}
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ color: '#999', textAlign: 'center', padding: '20px' }}>
                  No items found
                </div>
              )}
            </div>

            {/* Payment Information */}
            <div style={{
              backgroundColor: '#f8f9fa',
              borderRadius: '10px',
              padding: '15px',
              marginBottom: '20px'
            }}>
              <h4 style={{ marginBottom: '10px' }}>💳 Payment Information</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#999' }}>Payment Method</div>
                  <div style={{ fontSize: '14px' }}>{selectedOrder.payment_method || 'N/A'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '12px', color: '#999' }}>Payment Status</div>
                  <div><StatusBadge status={selectedOrder.payment_status} type="payment" /></div>
                </div>
                {selectedOrder.transaction_id && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={{ fontSize: '12px', color: '#999' }}>Transaction ID</div>
                    <div style={{ fontSize: '14px', wordBreak: 'break-all' }}>
                      {selectedOrder.transaction_id}
                    </div>
                  </div>
                )}
                {selectedOrder.screenshot_url && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={{ fontSize: '12px', color: '#999', marginBottom: '5px' }}>Payment Screenshot</div>
                    <img 
                      src={selectedOrder.screenshot_url} 
                      alt="Payment Screenshot"
                      style={{ 
                        maxWidth: '250px', 
                        maxHeight: '200px',
                        borderRadius: '8px', 
                        cursor: 'pointer',
                        border: '1px solid #e0e0e0',
                        objectFit: 'contain'
                      }}
                      onClick={() => window.open(selectedOrder.screenshot_url!, '_blank')}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Totals */}
            <div style={{
              borderTop: '2px solid #f0f0f0',
              paddingTop: '15px',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '18px',
              fontWeight: 'bold'
            }}>
              <span>Total</span>
              <span style={{ color: '#ff6b8b' }}>{formatPrice(selectedOrder.total_amount)}</span>
            </div>

            {/* Action Buttons */}
            {selectedOrder.payment_status === 'pending' && (
              <div style={{
                display: 'flex',
                gap: '10px',
                marginTop: '15px',
                paddingTop: '15px',
                borderTop: '1px solid #f0f0f0'
              }}>
                <Button 
                  onClick={() => {
                    approvePayment(selectedOrder.order_id);
                    setShowModal(false);
                  }}
                  style={{ flex: 1 }}
                >
                  ✅ Approve Payment
                </Button>
                <Button 
                  variant="danger"
                  onClick={() => {
                    rejectPayment(selectedOrder.order_id);
                    setShowModal(false);
                  }}
                  style={{ flex: 1 }}
                >
                  ❌ Reject Payment
                </Button>
              </div>
            )}

            <Button variant="secondary" onClick={() => setShowModal(false)} fullWidth style={{ marginTop: '15px' }}>
              Close
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
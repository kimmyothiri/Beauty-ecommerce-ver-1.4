'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { StatsCard, DataTable, StatusBadge } from '@/components/admin';
import { Button, Spinner } from '@/components/ui';
import type { 
  SalesData, 
  TopProduct, 
  RecentOrder, 
  SalesSummary,
  Status 
} from '@/types';
import { formatPrice, formatPriceShort, formatNumber } from '@/utils/currency';

// Define SalesDashboardData locally since it's not in types
interface SalesDashboardData {
  daily: SalesData;
  monthly: SalesData;
  yearly: SalesData;
  topProducts: TopProduct[];
  recentOrders: RecentOrder[];
  summary: SalesSummary;
}

const defaultSalesData: SalesDashboardData = {
  daily: {
    labels: ['No Data'],
    values: [0],
    total: 0,
    orders: 0,
    average: 0
  },
  monthly: {
    labels: ['No Data'],
    values: [0],
    total: 0,
    orders: 0,
    average: 0,
    growth: 0
  },
  yearly: {
    labels: ['No Data'],
    values: [0],
    total: 0,
    orders: 0,
    average: 0,
    growth: 0
  },
  topProducts: [],
  recentOrders: [],
  summary: {
    total_revenue: 0,
    total_orders: 0,
    average_order_value: 0,
    top_selling_product: 'N/A',
    total_products_sold: 0
  }
};

export default function AdminDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [salesData, setSalesData] = useState<SalesDashboardData>(defaultSalesData);
  const [timeRange, setTimeRange] = useState<'daily' | 'monthly' | 'yearly'>('daily');
  const [selectedDate, setSelectedDate] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin/login');
      return;
    }
    fetchSalesData();
  }, [timeRange, selectedDate]);

  const fetchSalesData = async () => {
    const token = localStorage.getItem('adminToken');
    setLoading(true);
    setError(null);
    
    try {
      let url = `http://localhost:5000/api/admin/sales?range=${timeRange}`;
      if (timeRange === 'daily' && selectedDate) {
        url += `&date=${selectedDate}`;
      }
      
      const res = await fetch(url, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (res.status === 401) {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminData');
        router.push('/admin/login');
        return;
      }
      
      const data = await res.json();
      
      if (data.success && data.data) {
        setSalesData(data.data);
      } else {
        setError(data.message || 'Failed to load sales data');
        setSalesData(defaultSalesData);
      }
    } catch (error) {
      console.error('Error fetching sales data:', error);
      setError('Network error. Please try again.');
      setSalesData(defaultSalesData);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: Status) => {
    const colors: Record<Status, { bg: string; text: string }> = {
      pending: { bg: '#fff3cd', text: '#856404' },
      processing: { bg: '#cce5ff', text: '#004085' },
      shipped: { bg: '#d4edda', text: '#155724' },
      delivered: { bg: '#d4edda', text: '#155724' },
      cancelled: { bg: '#f8d7da', text: '#721c24' },
      active: { bg: '#d4edda', text: '#155724' },
      inactive: { bg: '#f8d7da', text: '#721c24' }
    };
    return colors[status] || colors.pending;
  };

  const getMaxValue = (values: number[]) => {
    if (!values || values.length === 0) return 1;
    return Math.max(...values, 1);
  };

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '60vh' 
      }}>
        <Spinner size={40} />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <div style={{ fontSize: '48px', marginBottom: '20px' }}>⚠️</div>
        <h2 style={{ color: '#e74c3c' }}>{error}</h2>
        <p style={{ color: '#666', marginTop: '10px' }}>Please try refreshing the page</p>
        <Button onClick={fetchSalesData} style={{ marginTop: '20px' }}>
          Retry
        </Button>
      </div>
    );
  }

  const currentData = salesData?.[timeRange] || defaultSalesData[timeRange];
  const isDaily = timeRange === 'daily';

  // Recent Orders Columns for DataTable
  const recentOrderColumns = [
    { 
      key: 'order_id', 
      header: 'Order ID',
      render: (item: any) => `#${item.order_id}`
    },
    { 
      key: 'customer_name', 
      header: 'Customer',
      render: (item: any) => item.customer_name || 'Guest'
    },
    { 
      key: 'total_amount', 
      header: 'Amount',
      render: (item: any) => (
        <span style={{ fontWeight: 'bold', color: '#ff6b8b' }}>
          {formatPrice(item.total_amount)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (item: any) => <StatusBadge status={item.status} type="order" />
    },
    {
      key: 'order_date',
      header: 'Date',
      render: (item: any) => new Date(item.order_date).toLocaleDateString()
    }
  ];

  // Top Products Columns
  const topProductColumns = [
    { 
      key: 'rank', 
      header: '#',
      width: '40px',
      render: (_: any, index: number) => (
        <div style={{
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          background: index === 0 ? '#ffd700' : index === 1 ? '#c0c0c0' : index === 2 ? '#cd7f32' : '#f0f0f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 'bold',
          fontSize: '12px',
          color: index < 3 ? '#333' : '#666'
        }}>
          {index + 1}
        </div>
      )
    },
    { 
      key: 'product_name', 
      header: 'Product',
      render: (item: any) => (
        <div>
          <div style={{ fontWeight: '500', fontSize: '13px' }}>{item.product_name}</div>
          <div style={{ fontSize: '11px', color: '#666' }}>
            🛒 {formatNumber(item.total_sold)} units
          </div>
        </div>
      )
    },
    { 
      key: 'revenue', 
      header: 'Revenue',
      render: (item: any) => (
        <span style={{ fontWeight: 'bold', color: '#ff6b8b' }}>
          {formatPrice(item.revenue)}
        </span>
      )
    }
  ];

  return (
    <div>
      {/* Welcome Section */}
      <div style={{
        backgroundColor: 'white',
        padding: '20px 25px',
        borderRadius: '12px',
        marginBottom: '25px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
      }}>
        <h2 style={{ fontSize: '20px', margin: 0 }}>📊 Sales Dashboard</h2>
        <p style={{ color: '#666', marginTop: '5px' }}>Track your sales performance in real-time</p>
      </div>

      {/* Time Range Selector */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '15px',
        marginBottom: '25px',
        backgroundColor: 'white',
        padding: '15px 20px',
        borderRadius: '12px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
      }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Button
            variant={timeRange === 'daily' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTimeRange('daily')}
          >
            📅 Daily
          </Button>
          <Button
            variant={timeRange === 'monthly' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTimeRange('monthly')}
          >
            📆 Monthly
          </Button>
          <Button
            variant={timeRange === 'yearly' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTimeRange('yearly')}
          >
            📊 Yearly
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchSalesData}
          >
            🔄 Refresh
          </Button>
        </div>

        {isDaily && (
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            style={{
              padding: '8px 15px',
              border: '1px solid #ddd',
              borderRadius: '8px',
              fontSize: '14px'
            }}
          />
        )}
      </div>

      {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '15px',
        marginBottom: '25px'
      }}>
        <StatsCard 
          title="Revenue" 
          value={currentData?.total || 0} 
          icon="💰" 
          color="#ff6b8b"
          currency={true}
          compact={true}
          subtitle={isDaily ? 'Today' : timeRange === 'monthly' ? 'This month' : 'This year'}
        />
        <StatsCard 
          title="Orders" 
          value={currentData?.orders || 0} 
          icon="📦" 
          color="#3498db"
          format="number"
          subtitle={isDaily ? 'Today' : timeRange === 'monthly' ? 'This month' : 'This year'}
        />
        <StatsCard 
          title="Avg Order" 
          value={currentData?.average || 0} 
          icon="📊" 
          color="#2ecc71"
          currency={true}
          subtitle="Per order"
        />
        {!isDaily && (
          <StatsCard 
            title="Growth" 
            value={`${(currentData?.growth || 0) >= 0 ? '📈' : '📉'} ${Math.abs(currentData?.growth || 0).toFixed(1)}%`} 
            icon="" 
            color={(currentData?.growth || 0) >= 0 ? '#2ecc71' : '#e74c3c'}
            format="number"
            subtitle="vs previous period"
          />
        )}
      </div>

      {/* Chart */}
      <div style={{
        backgroundColor: 'white',
        padding: '20px',
        borderRadius: '12px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
        marginBottom: '25px'
      }}>
        <h2 style={{ fontSize: '16px', marginBottom: '15px' }}>
          {timeRange === 'daily' ? '📊 Daily Sales Trend' : timeRange === 'monthly' ? '📊 Monthly Sales Trend' : '📊 Yearly Sales Trend'}
        </h2>

        {!currentData?.labels || currentData.labels.length === 0 || currentData.labels[0] === 'No Data' ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
            <div style={{ fontSize: '40px', marginBottom: '10px' }}>📊</div>
            <p>No sales data for this period</p>
          </div>
        ) : (
          <div style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: '4px',
            height: '200px',
            padding: '10px 0 20px 0',
            overflowX: 'auto'
          }}>
            {currentData.labels.map((label: string, index: number) => {
              const value = currentData.values?.[index] || 0;
              const maxValue = getMaxValue(currentData.values || [0]);
              const height = (value / maxValue) * 160;
              
              return (
                <div
                  key={index}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    flex: 1,
                    minWidth: '25px'
                  }}
                >
                  <div style={{
                    width: '100%',
                    height: `${Math.max(height, 4)}px`,
                    background: 'linear-gradient(180deg, #ff6b8b 0%, #ff8fab 100%)',
                    borderRadius: '4px 4px 0 0',
                    transition: 'height 0.6s ease',
                    position: 'relative',
                    minHeight: height > 0 ? '4px' : '0px'
                  }}>
                    <span style={{
                      position: 'absolute',
                      top: '-20px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      fontSize: '9px',
                      color: '#666',
                      whiteSpace: 'nowrap',
                      fontWeight: '500'
                    }}>
                      {formatPriceShort(value)}
                    </span>
                  </div>
                  <div style={{
                    fontSize: '9px',
                    color: '#999',
                    marginTop: '5px',
                    textAlign: 'center',
                    width: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {label}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '15px',
        marginBottom: '25px'
      }}>
        <div style={{
          backgroundColor: 'white',
          padding: '15px 20px',
          borderRadius: '12px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          display: 'flex',
          alignItems: 'center',
          gap: '15px'
        }}>
          <div style={{ fontSize: '32px' }}>🏆</div>
          <div>
            <div style={{ fontSize: '12px', color: '#666' }}>Top Selling Product</div>
            <div style={{ fontSize: '16px', fontWeight: 'bold' }}>
              {salesData.summary?.top_selling_product || 'N/A'}
            </div>
          </div>
        </div>
        <div style={{
          backgroundColor: 'white',
          padding: '15px 20px',
          borderRadius: '12px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          display: 'flex',
          alignItems: 'center',
          gap: '15px'
        }}>
          <div style={{ fontSize: '32px' }}>📦</div>
          <div>
            <div style={{ fontSize: '12px', color: '#666' }}>Total Products Sold</div>
            <div style={{ fontSize: '16px', fontWeight: 'bold' }}>
              {formatNumber(salesData.summary?.total_products_sold || 0)}
            </div>
          </div>
        </div>
        <div style={{
          backgroundColor: 'white',
          padding: '15px 20px',
          borderRadius: '12px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          display: 'flex',
          alignItems: 'center',
          gap: '15px'
        }}>
          <div style={{ fontSize: '32px' }}>📈</div>
          <div>
            <div style={{ fontSize: '12px', color: '#666' }}>Average Order Value</div>
            <div style={{ fontSize: '16px', fontWeight: 'bold' }}>
              {formatPrice(salesData.summary?.average_order_value || 0)}
            </div>
          </div>
        </div>
      </div>

      {/* Top Products & Recent Orders - Side by Side */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '20px'
      }}>
        {/* Top Products */}
        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '12px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
        }}>
          <h2 style={{ fontSize: '16px', marginBottom: '15px' }}>🏆 Top Products</h2>
          {!salesData?.topProducts || salesData.topProducts.length === 0 ? (
            <p style={{ color: '#999', textAlign: 'center', padding: '20px' }}>No sales data yet</p>
          ) : (
            <DataTable 
              data={salesData.topProducts} 
              columns={topProductColumns} 
              emptyMessage="No products sold yet"
            />
          )}
        </div>

        {/* Recent Orders */}
        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '12px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
        }}>
          <h2 style={{ fontSize: '16px', marginBottom: '15px' }}>🛒 Recent Orders</h2>
          {!salesData?.recentOrders || salesData.recentOrders.length === 0 ? (
            <p style={{ color: '#999', textAlign: 'center', padding: '20px' }}>No recent orders</p>
          ) : (
            <DataTable 
              data={salesData.recentOrders} 
              columns={recentOrderColumns} 
              emptyMessage="No orders yet"
            />
          )}
        </div>
      </div>
    </div>
  );
}
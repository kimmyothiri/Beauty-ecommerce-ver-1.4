'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  StatsCard, 
  DataTable, 
  TableControls, 
  Modal, 
  StatusBadge, 
  ActionButtons,
  Pagination
} from '@/components/admin';
import { Button, Input, Spinner } from '@/components/ui';

interface InventoryItem {
  inventory_id: number;
  variant_id: number;
  quantity_in_stock: number;
  reorder_level: number;
  last_updated: string;
  size: string;
  color: string;
  price: string;
  product_name: string;
  product_id: number;
  // Computed fields
  total_stock?: number;
  status?: 'in_stock' | 'low_stock' | 'out_of_stock';
  brand_name?: string;
  serialNumber?: number;
}

export default function AdminInventoryPage() {
  const router = useRouter();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedProduct, setSelectedProduct] = useState<InventoryItem | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showAddStockModal, setShowAddStockModal] = useState(false);
  const [stockQuantity, setStockQuantity] = useState('');
  const [updating, setUpdating] = useState(false);
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  const [stats, setStats] = useState({
    totalProducts: 0,
    totalStock: 0,
    lowStockCount: 0,
    outOfStockCount: 0
  });

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin/login');
      return;
    }
    fetchInventory();
  }, [currentPage, itemsPerPage, searchTerm]);

  const fetchInventory = async () => {
    const token = localStorage.getItem('adminToken');
    setLoading(true);
    try {
      const res = await fetch(
        `http://localhost:5000/api/admin/inventory?page=${currentPage}&limit=${itemsPerPage}&search=${searchTerm}`,
        {
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );
      
      if (res.status === 401) {
        localStorage.removeItem('adminToken');
        router.push('/admin/login');
        return;
      }
      
      const data = await res.json();
      console.log('📦 Inventory response:', data);
      
      if (data.success) {
        // ✅ Process inventory items with computed fields
        const processedItems = (data.inventory || []).map((item: any) => {
          const quantity = item.quantity_in_stock || 0;
          const reorderLevel = item.reorder_level || 0;
          
          // Determine status
          let status: 'in_stock' | 'low_stock' | 'out_of_stock' = 'in_stock';
          if (quantity === 0) {
            status = 'out_of_stock';
          } else if (quantity <= reorderLevel) {
            status = 'low_stock';
          }
          
          return {
            ...item,
            total_stock: quantity,
            status: status,
            brand_name: item.brand_name || 'N/A',
            quantity_in_stock: quantity
          };
        });
        
        setInventory(processedItems);
        setTotalItems(data.total || processedItems.length);
        calculateStats(processedItems);
      } else {
        console.error('Failed to fetch inventory:', data.message);
        setInventory([]);
      }
    } catch (error) {
      console.error('Error fetching inventory:', error);
      setInventory([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (items: InventoryItem[]) => {
    const totalProducts = items.length;
    const totalStock = items.reduce((sum, item) => sum + (item.quantity_in_stock || 0), 0);
    const lowStockCount = items.filter(item => item.status === 'low_stock').length;
    const outOfStockCount = items.filter(item => item.status === 'out_of_stock').length;

    setStats({
      totalProducts,
      totalStock,
      lowStockCount,
      outOfStockCount
    });
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleItemsPerPageChange = (value: number) => {
    setItemsPerPage(value);
    setCurrentPage(1);
  };

  const updateStock = async (variantId: number, quantity: number) => {
    const token = localStorage.getItem('adminToken');
    setUpdating(true);
    try {
      const res = await fetch(`http://localhost:5000/api/admin/inventory/${variantId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ quantity: Number(quantity) })
      });

      const data = await res.json();

      if (res.ok) {
        alert(`✅ Stock updated successfully!`);
        setShowAddStockModal(false);
        setStockQuantity('');
        fetchInventory();
      } else {
        alert(data.message || 'Failed to update stock');
      }
    } catch (error) {
      console.error('Error updating stock:', error);
      alert('Failed to update stock');
    } finally {
      setUpdating(false);
    }
  };

  // ✅ FILTERED INVENTORY
  const filteredInventory = inventory
    .filter(item => {
      const search = searchTerm.toLowerCase();
      const matchesSearch = searchTerm === '' ||
        item.product_name?.toLowerCase().includes(search) ||
        item.color?.toLowerCase().includes(search) ||
        item.size?.toLowerCase().includes(search);

      const matchesStatus = filterStatus === 'all' || item.status === filterStatus;

      if (showLowStockOnly) {
        return matchesSearch && (item.status === 'low_stock' || item.status === 'out_of_stock');
      }

      return matchesSearch && matchesStatus;
    })
    .map((item, index, filteredArray) => {
      const serialNumber = filteredArray.length - index;
      return {
        ...item,
        serialNumber: serialNumber
      };
    });

  // ✅ COLUMNS
  const columns = [
    {
      key: 'serial',
      header: '#',
      width: '50px',
      render: (item: InventoryItem) => (
        <span style={{ color: '#999', fontSize: '13px', fontWeight: '600' }}>
          {item.serialNumber || 0}
        </span>
      )
    },
    { 
      key: 'product_name', 
      header: 'Product',
      render: (item: InventoryItem) => (
        <div>
          <div style={{ fontWeight: '500' }}>{item.product_name || 'N/A'}</div>
          <div style={{ fontSize: '12px', color: '#666' }}>ID: {item.product_id}</div>
        </div>
      )
    },
    { 
      key: 'variant', 
      header: 'Variant',
      render: (item: InventoryItem) => (
        <div style={{ fontSize: '13px' }}>
          {item.color && <span>🎨 {item.color}</span>}
          {item.color && item.size && ' | '}
          {item.size && <span>📏 {item.size}</span>}
          {!item.color && !item.size && <span style={{ color: '#999' }}>No variant</span>}
        </div>
      )
    },
    { 
      key: 'price', 
      header: 'Price',
      render: (item: InventoryItem) => (
        <span style={{ fontWeight: '500', color: '#0f7a87' }}>
          ${parseFloat(item.price || '0').toFixed(2)}
        </span>
      )
    },
    { 
      key: 'quantity_in_stock', 
      header: 'Stock',
      render: (item: InventoryItem) => {
        const quantity = item.quantity_in_stock || 0;
        let color = '#2ecc71';
        
        if (quantity === 0) {
          color = '#e74c3c';
        } else if (quantity <= (item.reorder_level || 0)) {
          color = '#f39c12';
        }
        
        return (
          <span style={{
            color: color,
            fontSize: '16px',
            fontWeight: 'bold'
          }}>
            {quantity}
          </span>
        );
      }
    },
    {
      key: 'reorder_level',
      header: 'Reorder Level',
      render: (item: InventoryItem) => (
        <span style={{ fontSize: '13px', color: '#666' }}>
          {item.reorder_level || 0}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (item: InventoryItem) => (
        <span style={{
          padding: '4px 12px',
          borderRadius: '12px',
          fontSize: '12px',
          fontWeight: '500',
          background: item.status === 'in_stock' ? '#d4edda' :
                     item.status === 'low_stock' ? '#fff3cd' : '#f8d7da',
          color: item.status === 'in_stock' ? '#155724' :
                 item.status === 'low_stock' ? '#856404' : '#721c24'
        }}>
          {item.status === 'in_stock' && '✅ In Stock'}
          {item.status === 'low_stock' && '⚠️ Low Stock'}
          {item.status === 'out_of_stock' && '❌ Out of Stock'}
        </span>
      )
    },
    {
      key: 'last_updated',
      header: 'Last Updated',
      render: (item: InventoryItem) => (
        <span style={{ fontSize: '12px', color: '#666' }}>
          {item.last_updated ? new Date(item.last_updated).toLocaleDateString() : 'N/A'}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (item: InventoryItem) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={() => {
              setSelectedProduct(item);
              setShowAddStockModal(true);
            }}
            style={{
              padding: '4px 10px',
              background: '#2ecc71',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px'
            }}
          >
            ➕ Add
          </button>
          <button
            onClick={() => {
              setSelectedProduct(item);
              setShowViewModal(true);
            }}
            style={{
              padding: '4px 10px',
              background: '#3498db',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px'
            }}
          >
            👁️ View
          </button>
        </div>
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
          <h1 style={{ fontSize: '24px', marginBottom: '5px', color: '#333' }}>📦 Inventory Management</h1>
          <p style={{ color: '#666' }}>Track and manage product stock levels</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Button 
            variant={showLowStockOnly ? 'primary' : 'secondary'}
            onClick={() => setShowLowStockOnly(!showLowStockOnly)}
          >
            {showLowStockOnly ? '🔴 Show All' : '⚠️ Low Stock Only'}
          </Button>
          <Button variant="secondary" onClick={fetchInventory}>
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
        <StatsCard title="Total Products" value={stats.totalProducts} icon="📦" color="#3498db" />
        <StatsCard title="Total Stock" value={stats.totalStock} icon="📊" color="#2ecc71" />
        <StatsCard title="Low Stock" value={stats.lowStockCount} icon="⚠️" color="#f39c12" />
        <StatsCard title="Out of Stock" value={stats.outOfStockCount} icon="🚫" color="#e74c3c" />
      </div>

      <TableControls
        searchValue={searchTerm}
        onSearchChange={handleSearch}
        searchPlaceholder="Search inventory by product, color, size..."
        onSearchClear={() => handleSearch('')}
        showPerPage={true}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={handleItemsPerPageChange}
        perPageOptions={[10, 25, 50, 100]}
        totalItems={totalItems}
        currentPage={currentPage}
        itemsPerPageDisplay={itemsPerPage}
      />

      {/* Status Filter */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '10px',
        marginBottom: '20px'
      }}>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{
            padding: '10px 15px',
            border: '1px solid #ddd',
            borderRadius: '8px',
            fontSize: '14px',
            background: 'white',
            cursor: 'pointer'
          }}
        >
          <option value="all">📋 All Status</option>
          <option value="in_stock">✅ In Stock</option>
          <option value="low_stock">⚠️ Low Stock</option>
          <option value="out_of_stock">❌ Out of Stock</option>
        </select>
        
        {filterStatus !== 'all' && (
          <button
            onClick={() => setFilterStatus('all')}
            style={{
              padding: '8px 16px',
              border: '1px solid #ddd',
              borderRadius: '20px',
              background: '#f8f9fa',
              color: '#666',
              cursor: 'pointer',
              fontSize: '12px'
            }}
          >
            ✕ Clear Filter
          </button>
        )}
      </div>

      {/* Data Table */}
      <DataTable 
        data={filteredInventory} 
        columns={columns} 
        emptyMessage={searchTerm || filterStatus !== 'all' ? 'No inventory matches your filters' : 'No inventory found'}
        rowStyle={(item: InventoryItem) => ({
          backgroundColor: item.status === 'low_stock' ? '#fffdf5' : 
                         item.status === 'out_of_stock' ? '#fff5f5' : 'white'
        })}
      />
      
      <Pagination
        currentPage={currentPage}
        totalPages={Math.ceil(totalItems / itemsPerPage)}
        onPageChange={setCurrentPage}
        totalItems={totalItems}
        itemsPerPage={itemsPerPage}
        siblingCount={1}
      />

      {/* Add Stock Modal */}
      <Modal isOpen={showAddStockModal} onClose={() => setShowAddStockModal(false)} title="➕ Add Stock" maxWidth="400px">
        {selectedProduct && (
          <>
            <div style={{ marginBottom: '20px' }}>
              <p><strong>Product:</strong> {selectedProduct.product_name}</p>
              <p><strong>Current Stock:</strong> {selectedProduct.quantity_in_stock || 0}</p>
              <p><strong>Variant:</strong> {selectedProduct.color || 'N/A'} {selectedProduct.size || ''}</p>
              <p><strong>Price:</strong> ${parseFloat(selectedProduct.price || '0').toFixed(2)}</p>
            </div>

            <Input
              label="Quantity to Add"
              type="number"
              value={stockQuantity}
              onChange={(e) => setStockQuantity(e.target.value)}
              placeholder="Enter quantity"
              min="1"
            />

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <Button 
                onClick={() => {
                  const qty = parseInt(stockQuantity);
                  if (qty > 0) {
                    updateStock(selectedProduct.variant_id, qty);
                  } else {
                    alert('Please enter a valid quantity');
                  }
                }}
                disabled={updating}
              >
                {updating ? 'Adding...' : '✅ Add Stock'}
              </Button>
              <Button variant="secondary" onClick={() => setShowAddStockModal(false)}>
                Cancel
              </Button>
            </div>
          </>
        )}
      </Modal>

      {/* View Inventory Modal */}
      <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="📦 Inventory Details" maxWidth="500px">
        {selectedProduct && (
          <>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '15px',
              padding: '15px',
              backgroundColor: '#f8f9fa',
              borderRadius: '10px',
              marginBottom: '20px'
            }}>
              <div>
                <div style={{ fontSize: '12px', color: '#999' }}>Product</div>
                <div style={{ fontWeight: '500' }}>{selectedProduct.product_name}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#999' }}>Product ID</div>
                <div style={{ fontWeight: '500' }}>#{selectedProduct.product_id}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#999' }}>Color</div>
                <div style={{ fontWeight: '500' }}>{selectedProduct.color || 'N/A'}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#999' }}>Size</div>
                <div style={{ fontWeight: '500' }}>{selectedProduct.size || 'N/A'}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#999' }}>Price</div>
                <div style={{ fontWeight: '500', color: '#0f7a87' }}>
                  ${parseFloat(selectedProduct.price || '0').toFixed(2)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#999' }}>Current Stock</div>
                <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#ff6b8b' }}>
                  {selectedProduct.quantity_in_stock || 0}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#999' }}>Reorder Level</div>
                <div style={{ fontWeight: '500' }}>{selectedProduct.reorder_level || 0}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#999' }}>Status</div>
                <div>
                  <span style={{
                    padding: '4px 12px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: '500',
                    background: selectedProduct.status === 'in_stock' ? '#d4edda' :
                               selectedProduct.status === 'low_stock' ? '#fff3cd' : '#f8d7da',
                    color: selectedProduct.status === 'in_stock' ? '#155724' :
                           selectedProduct.status === 'low_stock' ? '#856404' : '#721c24'
                  }}>
                    {selectedProduct.status === 'in_stock' && '✅ In Stock'}
                    {selectedProduct.status === 'low_stock' && '⚠️ Low Stock'}
                    {selectedProduct.status === 'out_of_stock' && '❌ Out of Stock'}
                  </span>
                </div>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <div style={{ fontSize: '12px', color: '#999' }}>Last Updated</div>
                <div>{selectedProduct.last_updated ? new Date(selectedProduct.last_updated).toLocaleString() : 'N/A'}</div>
              </div>
            </div>

            <Button variant="secondary" onClick={() => setShowViewModal(false)} fullWidth>
              Close
            </Button>
          </>
        )}
      </Modal>
    </div>
  );
}
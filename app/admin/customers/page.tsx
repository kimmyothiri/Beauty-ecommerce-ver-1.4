'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  StatsCard, 
  DataTable, 
  SearchBar, 
  Modal, 
   TableControls,
  StatusBadge, 
  ActionButtons,
  Pagination ,
  
} from '@/components/admin';
import { Button, Input, Spinner } from '@/components/ui';
import type { Customer } from '@/types';
import { formatPrice, formatPriceShort, formatNumber } from '@/utils/currency';

export default function AdminCustomersPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
const [currentPage, setCurrentPage] = useState(1);
const [itemsPerPage, setItemsPerPage] = useState(10);
const [totalItems, setTotalItems] = useState(0);

  // View Modal
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  
  // Create Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    customer_name: '',
    email: '',
    phone_number: '',
    address: '',
    username: '',
    password: '',
    skin_type: '',
    allergies: ''
  });

  // Edit Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Customer>>({
    customer_name: '',
    email: '',
    phone_number: '',
    address: '',
    skin_type: '',
    allergies: ''
  });
  const [editCustomerId, setEditCustomerId] = useState<number | null>(null);

  // Delete Modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteCustomer, setDeleteCustomer] = useState<Customer | null>(null);

 useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin/login');
      return;
    }
    fetchCustomers();
  }, [currentPage, itemsPerPage]); // ✅ page ပြောင်းတိုင်း fetch ပြန်လုပ်

 const fetchCustomers = async () => {
  const token = localStorage.getItem('adminToken');
  setLoading(true);
  try {
    // ✅ ဒီလိုပြင်ပါ
    const res = await fetch(
      `http://localhost:5000/api/admin/customers?page=${currentPage}&limit=${itemsPerPage}&search=${searchTerm}`,
      {
        headers: { 'Authorization': `Bearer ${token}` }
      }
    );
    const data = await res.json();
    
    if (data.success) {
      setCustomers(data.customers || []);
      setTotalItems(data.total || 0);
    }
  } catch (error) {
    console.error('Error fetching customers:', error);
  } finally {
    setLoading(false);
  }
};
  // ✅ Search လုပ်တဲ့အခါ page 1 ကိုပြန်သွား
  const handleSearch = (value: string) => {
  setSearchTerm(value);
  setCurrentPage(1);
};

const handleItemsPerPageChange = (value: number) => {
  setItemsPerPage(value);
  setCurrentPage(1);
};


  // ============================================================
  // ✅ CREATE CUSTOMER
  // ============================================================
  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);

    const token = localStorage.getItem('adminToken');
    try {
      const res = await fetch('http://localhost:5000/api/admin/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(createForm)
      });

      const data = await res.json();
      if (data.success) {
        alert('✅ Customer created successfully!');
        setShowCreateModal(false);
        setCreateForm({
          customer_name: '',
          email: '',
          phone_number: '',
          address: '',
          username: '',
          password: '',
          skin_type: '',
          allergies: ''
        });
        fetchCustomers();
      } else {
        alert(data.message || 'Failed to create customer');
      }
    } catch (error) {
      console.error('Error creating customer:', error);
      alert('Failed to create customer');
    } finally {
      setCreating(false);
    }
  };

  // ============================================================
  // ✅ EDIT CUSTOMER
  // ============================================================
  const handleEditCustomer = (customer: Customer) => {
    if (customer.customer_id) {
      setEditCustomerId(Number(customer.customer_id));
    }
    setEditForm({
      customer_name: customer.customer_name || '',
      email: customer.email || '',
      phone_number: customer.phone_number || '',
      address: customer.address || '',
      skin_type: customer.skin_type || '',
      allergies: customer.allergies || ''
    });
    setShowEditModal(true);
  };

  const handleUpdateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCustomerId) return;
    
    setEditing(true);
    const token = localStorage.getItem('adminToken');

    try {
      const res = await fetch(`http://localhost:5000/api/admin/customers/${editCustomerId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editForm)
      });

      const data = await res.json();
      if (data.success) {
        alert('✅ Customer updated successfully!');
        setShowEditModal(false);
        fetchCustomers();
      } else {
        alert(data.message || 'Failed to update customer');
      }
    } catch (error) {
      console.error('Error updating customer:', error);
      alert('Failed to update customer');
    } finally {
      setEditing(false);
    }
  };

  // ============================================================
  // ✅ DELETE CUSTOMER
  // ============================================================
  const handleDeleteCustomer = (customer: Customer) => {
    setDeleteCustomer(customer);
    setShowDeleteModal(true);
  };

  const confirmDeleteCustomer = async () => {
    if (!deleteCustomer || !deleteCustomer.customer_id) return;
    
    setDeleting(true);
    const token = localStorage.getItem('adminToken');

    try {
      const res = await fetch(`http://localhost:5000/api/admin/customers/${deleteCustomer.customer_id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await res.json();
      if (data.success) {
        alert('✅ Customer deleted successfully!');
        setShowDeleteModal(false);
        setDeleteCustomer(null);
        fetchCustomers();
      } else {
        alert(data.message || 'Failed to delete customer');
      }
    } catch (error) {
      console.error('Error deleting customer:', error);
      alert('Failed to delete customer');
    } finally {
      setDeleting(false);
    }
  };

  // ============================================================
  // ✅ FILTERED CUSTOMERS
  // ============================================================
  const filteredCustomers = customers.filter(customer => {
    const search = searchTerm.toLowerCase();
    return customer.customer_name?.toLowerCase().includes(search) ||
           customer.email?.toLowerCase().includes(search) ||
           customer.phone_number?.includes(search) ||
           customer.customer_id?.toString().includes(search);
  });

  // ============================================================
  // ✅ COLUMNS
  // ============================================================
  const columns = [
    { 
      key: 'customer_id', 
      header: 'ID', 
      width: '60px',
      render: (c: Customer) => (
        <span>#{c.customer_id || 'N/A'}</span>
      )
    },
    { 
      key: 'customer_name', 
      header: 'Customer',
      render: (c: Customer) => (
        <div>
          <div style={{ fontWeight: '500' }}>{c.customer_name || 'N/A'}</div>
          <div style={{ fontSize: '12px', color: '#999' }}>
            Joined: {c.created_at ? new Date(c.created_at).toLocaleDateString() : 'N/A'}
          </div>
        </div>
      )
    },
    { 
      key: 'email', 
      header: 'Contact',
      render: (c: Customer) => (
        <div>
          <div style={{ fontSize: '13px' }}>{c.email || 'N/A'}</div>
          <div style={{ fontSize: '12px', color: '#666' }}>{c.phone_number || 'N/A'}</div>
        </div>
      )
    },
    { 
      key: 'order_count', 
      header: 'Orders',
      render: (c: Customer) => (
        <span style={{
          padding: '4px 10px',
          borderRadius: '12px',
          fontSize: '14px',
          fontWeight: 'bold',
          backgroundColor: (c.order_count || 0) > 0 ? '#d4edda' : '#f8f9fa',
          color: (c.order_count || 0) > 0 ? '#155724' : '#666'
        }}>
          {c.order_count || 0}
        </span>
      )
    },
    { 
      key: 'total_spent', 
      header: 'Total Spent',
      render: (c: Customer) => (
        <span style={{ fontWeight: 'bold', color: '#ff6b8b' }}>
          {formatPrice(c.total_spent || 0)}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (c: Customer) => (
        <ActionButtons
          onView={() => { 
            setSelectedCustomer(c); 
            setShowViewModal(true); 
          }}
          onEdit={() => handleEditCustomer(c)}
          onDelete={() => handleDeleteCustomer(c)}
          customActions={[]}
        />
      )
    }
  ];

  // ============================================================
  // ✅ LOADING STATE
  // ============================================================
   if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <Spinner size={40} />
      </div>
    );
  }

  // ============================================================
  // ✅ RENDER
  // ============================================================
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
          <h1 style={{ fontSize: '24px', marginBottom: '5px', color: '#333' }}>👤 Customers</h1>
          <p style={{ color: '#666' }}>Manage your customer base ({formatNumber(customers.length)} total)</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          ➕ Add Customer
        </Button>
      </div>

        {/* Stats Cards */}
<div style={{
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
  gap: '15px',
  marginBottom: '25px'
}}>
  <StatsCard 
    title="Total Customers" 
    value={customers.length} 
    icon="👥" 
    color="#3498db" 
    format="number"
    subtitle={`${formatNumber(customers.length)} total`}
  />
  <StatsCard 
    title="Total Orders" 
    value={customers.reduce((sum, c) => sum + (c.order_count || 0), 0)} 
    icon="📦" 
    color="#2ecc71"
    format="number"
    subtitle="All time orders"
  />
  <StatsCard 
    title="Total Revenue" 
    // ✅ ဒီနေရာကို ပြင်ပါ - Number() နဲ့ ပြောင်းပါ
    value={customers.reduce((sum, c) => sum + Number(c.total_spent || 0), 0)} 
    icon="💰" 
    color="#9b59b6"
    currency={true}
    compact={true}
    subtitle="All time revenue"
  />
  <StatsCard 
    title="Avg Orders/Customer" 
    value={customers.length > 0 ? (customers.reduce((sum, c) => sum + (c.order_count || 0), 0) / customers.length).toFixed(1) : 0} 
    icon="📊" 
    color="#f39c12"
    format="number"
    subtitle="Average per customer"
  />
      </div>

    {/* ✅ အသစ် - ဒီဟာ ထည့်ပါ */}
<TableControls
  searchValue={searchTerm}
  onSearchChange={handleSearch}
  searchPlaceholder="Search by name, email, phone..."
  onSearchClear={() => handleSearch('')}
  showPerPage={true}
  itemsPerPage={itemsPerPage}
  onItemsPerPageChange={handleItemsPerPageChange}
  perPageOptions={[10, 25, 50, 100]}
  totalItems={totalItems}
  currentPage={currentPage}
  itemsPerPageDisplay={itemsPerPage}
/>
<DataTable 
  data={customers} 
  columns={columns} 
  emptyMessage={searchTerm ? 'No customers match your search' : 'No customers found'} 
/>

{/* ✅ ဒီဟာ ထည့်ပါ */}
<Pagination
  currentPage={currentPage}
  totalPages={Math.ceil(totalItems / itemsPerPage)}
  onPageChange={setCurrentPage}
  totalItems={totalItems}
  itemsPerPage={itemsPerPage}
  siblingCount={1}
/>

      {/* ============================================================
          CREATE CUSTOMER MODAL
          ============================================================ */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="➕ Add New Customer" maxWidth="550px">
        <form onSubmit={handleCreateCustomer}>
          <Input
            label="Customer Name *"
            value={createForm.customer_name}
            onChange={(e) => setCreateForm({ ...createForm, customer_name: e.target.value })}
            required
            placeholder="Enter customer name"
          />
          <Input
            label="Email *"
            type="email"
            value={createForm.email}
            onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
            required
            placeholder="Enter email"
          />
          <Input
            label="Phone Number"
            value={createForm.phone_number}
            onChange={(e) => setCreateForm({ ...createForm, phone_number: e.target.value })}
            placeholder="Enter phone number"
          />
          <Input
            label="Address"
            type="textarea"
            value={createForm.address}
            onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
            placeholder="Enter address"
            rows={2}
          />
          <Input
            label="Username *"
            value={createForm.username}
            onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })}
            required
            placeholder="Choose username"
          />
          <Input
            label="Password *"
            type="password"
            value={createForm.password}
            onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
            required
            placeholder="Create password"
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <Input
              label="Skin Type"
              value={createForm.skin_type}
              onChange={(e) => setCreateForm({ ...createForm, skin_type: e.target.value })}
              placeholder="e.g., dry, oily, combination"
            />
            <Input
              label="Allergies"
              value={createForm.allergies}
              onChange={(e) => setCreateForm({ ...createForm, allergies: e.target.value })}
              placeholder="e.g., Fragrance, Parabens"
            />
          </div>
          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <Button type="submit" disabled={creating}>
              {creating ? 'Creating...' : 'Create Customer'}
            </Button>
            <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* ============================================================
          VIEW CUSTOMER MODAL
          ============================================================ */}
      <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="Customer Details" maxWidth="600px">
        {selectedCustomer && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '20px' }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #ff6b8b 0%, #ff8fab 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '36px',
                color: 'white'
              }}>
                {selectedCustomer.customer_name?.charAt(0) || '?'}
              </div>
              <div>
                <h3 style={{ fontSize: '20px', marginBottom: '5px' }}>
                  {selectedCustomer.customer_name || 'N/A'}
                </h3>
                <div style={{ color: '#666' }}>Customer ID: #{selectedCustomer.customer_id || 'N/A'}</div>
                <div style={{ color: '#666' }}>
                  Joined: {selectedCustomer.created_at ? new Date(selectedCustomer.created_at).toLocaleDateString() : 'N/A'}
                </div>
              </div>
            </div>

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
                <div style={{ fontSize: '12px', color: '#999' }}>Email</div>
                <div style={{ fontWeight: '500' }}>{selectedCustomer.email || 'N/A'}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#999' }}>Phone</div>
                <div style={{ fontWeight: '500' }}>{selectedCustomer.phone_number || 'N/A'}</div>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <div style={{ fontSize: '12px', color: '#999' }}>Address</div>
                <div style={{ fontWeight: '500' }}>{selectedCustomer.address || 'N/A'}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#999' }}>Skin Type</div>
                <div style={{ fontWeight: '500' }}>{selectedCustomer.skin_type || 'N/A'}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#999' }}>Allergies</div>
                <div style={{ fontWeight: '500' }}>{selectedCustomer.allergies || 'None'}</div>
              </div>
            </div>

            {/* ✅ ORDER STATS */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '15px',
              padding: '15px',
              backgroundColor: '#fff3cd',
              borderRadius: '10px',
              marginBottom: '20px'
            }}>
              <div>
                <div style={{ fontSize: '12px', color: '#856404' }}>Total Orders</div>
                <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#856404' }}>
                  {selectedCustomer.order_count || 0}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#856404' }}>Total Spent</div>
                <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#856404' }}>
                  {formatPrice(selectedCustomer.total_spent || 0)}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <Button 
                variant="secondary" 
                onClick={() => {
                  router.push(`/admin/orders?customer=${selectedCustomer.customer_id}`);
                  setShowViewModal(false);
                }}
              >
                📦 View Orders
              </Button>
              <Button 
                onClick={() => {
                  setShowViewModal(false);
                  handleEditCustomer(selectedCustomer);
                }}
              >
                ✏️ Edit Customer
              </Button>
              <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ============================================================
          EDIT CUSTOMER MODAL
          ============================================================ */}
      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="✏️ Edit Customer" maxWidth="550px">
        <form onSubmit={handleUpdateCustomer}>
          <Input
            label="Customer Name *"
            value={editForm.customer_name || ''}
            onChange={(e) => setEditForm({ ...editForm, customer_name: e.target.value })}
            required
            placeholder="Enter customer name"
          />
          <Input
            label="Email *"
            type="email"
            value={editForm.email || ''}
            onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
            required
            placeholder="Enter email"
          />
          <Input
            label="Phone Number"
            value={editForm.phone_number || ''}
            onChange={(e) => setEditForm({ ...editForm, phone_number: e.target.value })}
            placeholder="Enter phone number"
          />
          <Input
            label="Address"
            type="textarea"
            value={editForm.address || ''}
            onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
            placeholder="Enter address"
            rows={2}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <Input
              label="Skin Type"
              value={editForm.skin_type || ''}
              onChange={(e) => setEditForm({ ...editForm, skin_type: e.target.value })}
              placeholder="e.g., dry, oily, combination"
            />
            <Input
              label="Allergies"
              value={editForm.allergies || ''}
              onChange={(e) => setEditForm({ ...editForm, allergies: e.target.value })}
              placeholder="e.g., Fragrance, Parabens"
            />
          </div>
          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <Button type="submit" disabled={editing}>
              {editing ? 'Updating...' : 'Update Customer'}
            </Button>
            <Button variant="secondary" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* ============================================================
          DELETE CUSTOMER MODAL
          ============================================================ */}
      <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="🗑️ Delete Customer" maxWidth="450px">
        {deleteCustomer && (
          <div>
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontSize: '48px', marginBottom: '15px' }}>⚠️</div>
              <h3 style={{ marginBottom: '10px' }}>Are you sure?</h3>
              <p style={{ color: '#666', marginBottom: '5px' }}>
                You are about to delete customer:
              </p>
              <p style={{ fontWeight: 'bold', fontSize: '16px' }}>
                {deleteCustomer.customer_name}
              </p>
              <p style={{ fontSize: '13px', color: '#999' }}>
                ID: #{deleteCustomer.customer_id || 'N/A'} • Email: {deleteCustomer.email || 'N/A'}
              </p>
              <p style={{ color: '#e74c3c', fontSize: '13px', marginTop: '10px' }}>
                ⚠️ This action cannot be undone. All customer data will be permanently removed.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '10px' }}>
              <Button 
                variant="danger" 
                onClick={confirmDeleteCustomer}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : '🗑️ Yes, Delete Customer'}
              </Button>
              <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
// app/admin/products/page.tsx
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { 
  StatsCard, 
  DataTable, 
  TableControls,
  Modal, 
  StatusBadge, 
  ActionButtons
} from '@/components/admin';
import { Button, Input, Spinner } from '@/components/ui';
import type { 
  Product, 
  Category, 
  Brand, 
  Supplier, 
  ProductImage, 
  ProductVariant 
} from '@/types';
import { getStockQuantity, isProductActive } from '@/types';
import { formatPrice, formatPriceShort, formatNumber } from '@/utils/currency';

interface ProductWithDetails extends Product {
  variations?: ProductVariant[];
  total_stock?: number;
  _raw?: any;
  serialNumber?: number; 
  original_price?: number;
  category_ids?: number[];
}

interface VariationForm {
  size: string;
  color: string;
  price: number;
  stock: number;
}

interface VariationPayload {
  size: string;
  color: string;
  price: number;
  stock_quantity: number;
}

type FilterStatus = 'all' | 'active' | 'inactive';

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductWithDetails[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // ✅ Search state - separate from the actual search term
  const [searchInput, setSearchInput] = useState(''); // What user types
  const [searchTerm, setSearchTerm] = useState(''); // What actually gets searched
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [filterBrand, setFilterBrand] = useState<string>('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductWithDetails | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [cloudImageUrl, setCloudImageUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Categories state
  const [selectedCategories, setSelectedCategories] = useState<number[]>([]);

  // Brand & Supplier Modals
  const [showNewBrandModal, setShowNewBrandModal] = useState(false);
  const [showNewSupplierModal, setShowNewSupplierModal] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandDescription, setNewBrandDescription] = useState('');
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierContactNumber, setNewSupplierContactNumber] = useState('');
  const [newSupplierEmail, setNewSupplierEmail] = useState('');
  const [newSupplierAddress, setNewSupplierAddress] = useState('');
  const [addingSupplier, setAddingSupplier] = useState(false);
  const [addingBrand, setAddingBrand] = useState(false);

  // Image Management Modal
  const [showImageModal, setShowImageModal] = useState(false);
  const [imageProduct, setImageProduct] = useState<ProductWithDetails | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  const [primaryImageId, setPrimaryImageId] = useState<number | null>(null);

  // Variations
  const [variations, setVariations] = useState<VariationForm[]>([
    { 
      size: '', 
      color: '',
      price: 0, 
      stock: 0 
    }
  ]);

  // Load More States
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  // Form Data
  const [formData, setFormData] = useState({
    product_name: '',
    original_price: '',
    description: '',
    brand_id: '',
    supplier_id: '',
    is_active: true,
    image_file: null as File | null
  });

  // ============================================================
  // IMAGE MANAGEMENT FUNCTIONS
  // ============================================================
  const fetchProductImages = async (productId: number) => {
    const token = localStorage.getItem('adminToken');
    try {
      const res = await fetch(`http://localhost:5000/api/admin/products/${productId}/images`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setProductImages(data.images || []);
        const primary = data.images?.find((img: ProductImage) => img.is_primary === true);
        setPrimaryImageId(primary?.image_id || null);
      }
    } catch (error) {
      console.error('Error fetching product images:', error);
    }
  };

  const openImageManager = async (product: ProductWithDetails) => {
    setImageProduct(product);
    await fetchProductImages(product.product_id);
    setImageFiles([]);
    setImagePreviews([]);
    setShowImageModal(true);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(file => {
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
      return allowedTypes.includes(file.type) && file.size <= 5 * 1024 * 1024;
    });

    if (validFiles.length !== files.length) {
      alert('Some files were skipped. Please use valid image files under 5MB.');
    }

    setImageFiles(prev => [...prev, ...validFiles]);

    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        setImagePreviews(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const uploadImages = async () => {
    if (imageFiles.length === 0) {
      alert('Please select at least one image');
      return;
    }

    if (!imageProduct) return;

    setUploadingImages(true);
    const token = localStorage.getItem('adminToken');

    try {
      const uploadPromises = imageFiles.map(async (file) => {
        const formData = new FormData();
        formData.append('image', file);
        formData.append('product_id', String(imageProduct.product_id));

        const res = await fetch('http://localhost:5000/api/admin/upload-product-image', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        });

        const data = await res.json();
        if (!data.success) {
          throw new Error(data.message || 'Upload failed');
        }
        return data;
      });

      await Promise.all(uploadPromises);
      
      alert('✅ Images uploaded successfully!');
      await fetchProductImages(imageProduct.product_id);
      setImageFiles([]);
      setImagePreviews([]);
      fetchData(true);
    } catch (error) {
      console.error('Error uploading images:', error);
      alert('Failed to upload images');
    } finally {
      setUploadingImages(false);
    }
  };

  const deleteImage = async (imageId: number) => {
    if (!confirm('Delete this image?')) return;

    const token = localStorage.getItem('adminToken');
    try {
      const res = await fetch(`http://localhost:5000/api/admin/products/image/${imageId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        alert('✅ Image deleted!');
        await fetchProductImages(imageProduct!.product_id);
        fetchData(true);
      }
    } catch (error) {
      console.error('Error deleting image:', error);
      alert('Failed to delete image');
    }
  };

  const setPrimaryImage = async (imageId: number) => {
    const token = localStorage.getItem('adminToken');
    try {
      const res = await fetch(`http://localhost:5000/api/admin/products/image/${imageId}/primary`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        alert('✅ Primary image updated!');
        await fetchProductImages(imageProduct!.product_id);
        fetchData(true);
      }
    } catch (error) {
      console.error('Error setting primary image:', error);
      alert('Failed to update primary image');
    }
  };

  // ============================================================
  // ✅ FETCH CATEGORIES
  // ============================================================
  const fetchCategories = async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    
    try {
      console.log('🔍 Fetching categories...');
      const res = await fetch('http://localhost:5000/api/admin/categories', {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (res.ok) {
        const data = await res.json();
        console.log('📦 Categories response:', data);
        
        if (data.success && data.categories) {
          setCategories(data.categories);
          console.log('✅ Categories set:', data.categories.length);
        } else if (Array.isArray(data)) {
          setCategories(data);
          console.log('✅ Categories set (array):', data.length);
        } else {
          setCategories([]);
        }
      } else {
        console.error('❌ Failed to fetch categories:', res.status);
        setCategories([]);
      }
    } catch (error) {
      console.error('❌ Error fetching categories:', error);
      setCategories([]);
    }
  };

  // ============================================================
  // USE EFFECTS
  // ============================================================
  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin/login');
      return;
    }
    fetchData(true);
    fetchBrands();
    fetchSuppliers();
    fetchCategories();
  }, []); // ✅ Run once on mount

  // ✅ Fetch when search term, status, or brand changes
  useEffect(() => {
    if (loading) return;
    fetchData(true);
  }, [searchTerm, filterStatus, filterBrand]); // ✅ Use searchTerm (not searchInput)

  // ✅ Also fetch categories when modal opens
  useEffect(() => {
    if (showModal && categories.length === 0) {
      fetchCategories();
    }
  }, [showModal]);

  const resetForm = () => {
    setFormData({
      product_name: '',
      original_price: '', 
      description: '',
      brand_id: '',
      supplier_id: '',
      is_active: true,
      image_file: null
    });
    setVariations([{ size: '', color: '', price: 0, stock: 0 }]);
    setSelectedCategories([]);
    setImagePreview(null);
    setCloudImageUrl(null);
    setEditingProduct(null);
  };

  // Stats Calculations
  const totalProducts = products.length;
  const activeProducts = products.filter(p => p.is_active === true).length;
  const inactiveProducts = products.filter(p => p.is_active === false).length;
  
  const totalStock = products.reduce((sum, p) => {
    if (p.variations && p.variations.length > 0) {
      return sum + p.variations.reduce((s, v) => s + (getStockQuantity(v) || 0), 0);
    }
    return sum + (getStockQuantity(p) || 0);
  }, 0);

  // ============================================================
  // FETCH DATA
  // ============================================================
  const fetchData = async (reset = false) => {
    const token = localStorage.getItem('adminToken');
    
    if (reset) {
      setLoading(true);
      setPage(1);
      setProducts([]);
    } else {
      setLoadingMore(true);
    }
    
    setError(null);
    
    try {
      const currentPage = reset ? 1 : page;
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: limit.toString(),
      });
      
      // ✅ Use searchTerm (not searchInput)
      if (searchTerm && searchTerm.trim()) {
        params.append('search', searchTerm.trim());
      }
      
      if (filterStatus !== 'all') {
        params.append('status', filterStatus);
      }
      
      if (filterBrand) {
        params.append('brand_id', filterBrand);
      }
      
      console.log('🔍 Fetching with params:', params.toString());
      
      const productsRes = await fetch(
        `http://localhost:5000/api/admin/products?${params.toString()}`,
        {
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );
      
      if (productsRes.status === 401) {
        localStorage.removeItem('adminToken');
        router.push('/admin/login');
        return;
      }
      
      const productsData = await productsRes.json();
      
      if (productsData.success) {
        const normalizedProducts = (productsData.products || []).map((product: any) => {
          const isActive = product.is_active === true || 
                          product.is_active === 1 || 
                          product.is_active === 'true' ||
                          product.status === 'active' ||
                          product.status === 'published';
          
          let categoryIds = [];
          if (product.category_ids) {
            if (Array.isArray(product.category_ids)) {
              categoryIds = product.category_ids;
            } else if (typeof product.category_ids === 'string') {
              categoryIds = product.category_ids.split(',').map(Number);
            }
          }
          
          return {
            ...product,
            is_active: isActive,
            stock_quantity: getStockQuantity(product),
            original_price: product.original_price || product.price || 0,
            category_ids: categoryIds,
          };
        });
    
        const sortedProducts = normalizedProducts.sort((a: any, b: any) => {
          const dateA = new Date(a.created_at || a.createdAt || 0).getTime();
          const dateB = new Date(b.created_at || b.createdAt || 0).getTime();
          return dateB - dateA;
        });

        const productsWithVariations = await Promise.all(
          sortedProducts.map(async (product: ProductWithDetails) => {
            try {
              const variationsRes = await fetch(`http://localhost:5000/api/admin/products/${product.product_id}/variations`, {
                headers: { 'Authorization': `Bearer ${token}` }
              });
              const variationsData = await variationsRes.json();
              if (variationsData.success) {
                product.variations = variationsData.variations.map((v: any) => ({
                  variant_id: v.variant_id,
                  size: v.size || '',
                  color: v.color || '',
                  price: v.price || 0,
                  stock_quantity: getStockQuantity(v),
                  image_url: v.image_url || '',
                }));
              }
            } catch (err) {
              console.error(`Error fetching variations for product ${product.product_id}:`, err);
            }
            return product;
          })
        );
        
        if (reset) {
          setProducts(productsWithVariations);
        } else {
          setProducts(prev => [...prev, ...productsWithVariations]);
        }
        
        setTotalItems(productsData.total || 0);
        setHasMore(productsData.products?.length === limit);
        setPage(currentPage + 1);
      }

      if (reset && categories.length === 0) {
        await fetchCategories();
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // ============================================================
  // HANDLERS
  // ============================================================
  const handleLoadMore = () => {
    fetchData(false);
  };

  // ✅ Search handler - updates searchInput but doesn't trigger search
  const handleSearchInputChange = (value: string) => {
    setSearchInput(value);
  };

  // ✅ Execute search - called on button click or Enter key
  const handleSearchSubmit = () => {
    setSearchTerm(searchInput);
  };

  // ✅ Clear search
  const handleSearchClear = () => {
    setSearchInput('');
    setSearchTerm('');
    // Focus back on search input
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };

  // ✅ Handle Enter key in search input
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearchSubmit();
    }
  };

  const handleFilterStatusChange = (value: FilterStatus) => {
    setFilterStatus(value);
  };

  const handleBrandFilterChange = (value: string) => {
    setFilterBrand(value);
  };

  // ============================================================
  // PRODUCT CRUD
  // ============================================================
  const handleAddProduct = () => {
    resetForm();
    setShowModal(true);
  };

  const handleEditProduct = async (product: ProductWithDetails) => {
    setEditingProduct(product);
    setFormData({
      product_name: product.product_name,
      original_price: product.price?.toString() || '',
      description: product.description || '',
      brand_id: product.brand_id?.toString() || '',
      supplier_id: product.supplier_id?.toString() || '',
      is_active: product.is_active,
      image_file: null
    });
    setImagePreview(product.image_url || null);
    setCloudImageUrl(product.image_url || null);
    
    if (product.category_ids && product.category_ids.length > 0) {
      setSelectedCategories(product.category_ids);
    } else {
      setSelectedCategories([]);
    }
    
    const token = localStorage.getItem('adminToken');
    try {
      const res = await fetch(`http://localhost:5000/api/admin/products/${product.product_id}/variations`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && data.variations && data.variations.length > 0) {
        setVariations(data.variations.map((v: any) => ({
          size: v.size || '',
          color: v.color || '',
          price: v.price || 0,
          stock: getStockQuantity(v)
        })));
      } else {
        setVariations([{ size: '', color: '', price: 0, stock: 0 }]);
      }
    } catch (error) {
      console.error('Error fetching variations:', error);
      setVariations([{ size: '', color: '', price: 0, stock: 0 }]);
    }
    
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    
    try {
      let imageUrl = cloudImageUrl;
      
      if (formData.image_file) {
        imageUrl = await uploadImageToCloud(formData.image_file);
      }
      
      if (editingProduct && !imageUrl) {
        imageUrl = editingProduct.image_url || null;
      }
      
      const finalVariations: VariationPayload[] = variations
        .filter(v => v.size || v.color)
        .map(v => ({
          size: v.size || '',
          color: v.color || '',
          price: Number(v.price) || 0,
          stock_quantity: Number(v.stock) || 0
        }));
      
      const originalPrice = parseFloat(formData.original_price) || 0;
      
      const submitData = {
        product_name: formData.product_name,
        price: originalPrice,  
        description: formData.description || '',
        brand_id: formData.brand_id ? parseInt(formData.brand_id) : null,
        supplier_id: formData.supplier_id ? parseInt(formData.supplier_id) : null,
        is_active: formData.is_active,
        image_url: imageUrl,
        variations: finalVariations,
        category_ids: selectedCategories
      };

      console.log('📤 Submitting data:', submitData);

      const url = editingProduct 
        ? `http://localhost:5000/api/admin/products/${editingProduct.product_id}`
        : 'http://localhost:5000/api/admin/products';
      
      const method = editingProduct ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(submitData)
      });
      
      const data = await res.json();
      
      if (res.ok && data.success) {
        setShowModal(false);
        resetForm();
        fetchData(true);
        alert(editingProduct ? '✅ Product updated successfully!' : '✅ Product added successfully!');
      } else {
        alert(data.message || 'Failed to save product');
      }
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Failed to save product');
    }
  };

  // ... rest of the functions (addVariation, removeVariation, updateVariation, etc.) ...
  // These remain the same as before

  // ============================================================
  // VARIATIONS FUNCTIONS
  // ============================================================
  const addVariation = () => {
    setVariations([...variations, { size: '', color: '', price: 0, stock: 0 }]);
  };

  const removeVariation = (index: number) => {
    setVariations(variations.filter((_, i) => i !== index));
  };

  const updateVariation = (index: number, field: keyof VariationForm, value: string | number) => {
    const updated = [...variations];
    updated[index] = { ...updated[index], [field]: value };
    setVariations(updated);
  };

  // ============================================================
  // PRODUCT STATUS
  // ============================================================
  const handleDeactivateProduct = async (productId: number) => {
    if (!confirm('Deactivate this product?')) return;
    
    const product = products.find(p => p.product_id === productId);
    if (!product) return;
    
    const token = localStorage.getItem('adminToken');
    
    try {
      const updateData = {
        product_name: product.product_name,
        price: product.price || 0,
        description: product.description || '',
        brand_id: product.brand_id || null,
        supplier_id: product.supplier_id || null,
        is_active: false,
        image_url: product.image_url || null,
        variations: product.variations?.map(v => ({
          size: v.size || '',
          color: v.color || '',
          price: v.price || 0,
          stock_quantity: v.stock_quantity || 0
        })) || [],
        category_ids: selectedCategories
      };
      
      const res = await fetch(`http://localhost:5000/api/admin/products/${productId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updateData)
      });
      
      if (res.ok) {
        fetchData(true);
        alert('✅ Product deactivated successfully!');
      }
    } catch (error) {
      console.error('Error deactivating product:', error);
      alert('Failed to deactivate product');
    }
  };

  const handleActivateProduct = async (productId: number) => {
    if (!confirm('Activate this product?')) return;
    
    const product = products.find(p => p.product_id === productId);
    if (!product) return;
    
    const token = localStorage.getItem('adminToken');
    
    try {
      const updateData = {
        product_name: product.product_name,
        price: product.price || 0,
        description: product.description || '',
        brand_id: product.brand_id || null,
        supplier_id: product.supplier_id || null,
        is_active: true,
        image_url: product.image_url || null,
        variations: product.variations?.map(v => ({
          size: v.size || '',
          color: v.color || '',
          price: v.price || 0,
          stock_quantity: v.stock_quantity || 0
        })) || [],
        category_ids: selectedCategories
      };
      
      const res = await fetch(`http://localhost:5000/api/admin/products/${productId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updateData)
      });
      
      if (res.ok) {
        fetchData(true);
        alert('✅ Product activated successfully!');
      }
    } catch (error) {
      console.error('Error activating product:', error);
      alert('Failed to activate product');
    }
  };

  // ============================================================
  // IMAGE FUNCTIONS
  // ============================================================
  const handleImageSelectForProduct = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        alert('Please upload a valid image (JPEG, PNG, WEBP, or GIF)');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB');
        return;
      }
      
      setCloudImageUrl(null);
      setFormData({ ...formData, image_file: file });
      
      const reader = new FileReader();
      reader.onload = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadImageToCloud = async (file: File): Promise<string> => {
    const token = localStorage.getItem('adminToken');
    const uploadFormData = new FormData();
    uploadFormData.append('image', file);
    
    const res = await fetch('http://localhost:5000/api/admin/upload-image', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: uploadFormData
    });
    
    const data = await res.json();
    if (data.success) {
      return data.image_url;
    } else {
      throw new Error(data.message || 'Upload failed');
    }
  };

  const removeImage = () => {
    setFormData({ ...formData, image_file: null });
    setImagePreview(null);
    setCloudImageUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // ============================================================
  // BRAND & SUPPLIER FUNCTIONS
  // ============================================================
  const createBrand = async () => {
    if (!newBrandName.trim()) {
      alert('Please enter a brand name');
      return;
    }
    
    setAddingBrand(true);
    const token = localStorage.getItem('adminToken');
    
    if (!token) {
      alert('Authentication required. Please login again.');
      setAddingBrand(false);
      return;
    }
    
    try {
      console.log('📡 Creating brand with token...');
      const res = await fetch('http://localhost:5000/api/admin/brands', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          brand_name: newBrandName.trim(),
          description: newBrandDescription.trim() || null
        })
      });
      
      if (!res.ok) {
        if (res.status === 401) {
          alert('Session expired. Please login again.');
          localStorage.removeItem('adminToken');
          setAddingBrand(false);
          return;
        }
        const errorData = await res.json();
        throw new Error(errorData.message || `HTTP error! status: ${res.status}`);
      }
      
      const data = await res.json();
      console.log('📦 Create brand response:', data);
      
      if (data.success) {
        alert('✅ Brand created successfully!');
        setNewBrandName('');
        setNewBrandDescription('');
        setShowNewBrandModal(false);
        await fetchBrands();
      } else {
        alert(data.message || 'Failed to create brand');
      }
    } catch (error) {
      console.error('Error creating brand:', error);
      alert('Failed to create brand: ' + (error as Error).message);
    } finally {
      setAddingBrand(false);
    }
  };

  const createSupplier = async () => {
    if (!newSupplierName.trim()) {
      alert('Please enter a supplier name');
      return;
    }
    
    setAddingSupplier(true);
    const token = localStorage.getItem('adminToken');
    
    try {
      const res = await fetch('http://localhost:5000/api/admin/suppliers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          supplier_name: newSupplierName,
          contact_number: newSupplierContactNumber,
          email: newSupplierEmail,
          address: newSupplierAddress
        })
      });
      
      const data = await res.json();
      if (data.success) {
        alert('✅ Supplier created successfully!');
        setNewSupplierName('');
        setNewSupplierContactNumber('');
        setNewSupplierEmail('');
        setNewSupplierAddress('');
        setShowNewSupplierModal(false);
        fetchSuppliers();
      } else {
        alert(data.message || 'Failed to create supplier');
      }
    } catch (error) {
      console.error('Error creating supplier:', error);
      alert('Failed to create supplier');
    } finally {
      setAddingSupplier(false);
    }
  };

  const fetchBrands = async () => {
    const token = localStorage.getItem('adminToken');
    
    if (!token) {
      console.error('❌ No admin token found');
      setBrands([]);
      return;
    }
    
    try {
      console.log('📡 Fetching brands with token...');
      const res = await fetch('http://localhost:5000/api/admin/brands', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('📡 Response status:', res.status);
      
      if (!res.ok) {
        if (res.status === 401) {
          console.error('❌ Unauthorized - token expired');
          localStorage.removeItem('adminToken');
          setBrands([]);
          return;
        }
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      const data = await res.json();
      console.log('📦 Brands response:', data);
      
      if (data.success && data.brands) {
        console.log('✅ Setting brands:', data.brands);
        setBrands(data.brands);
      } else if (Array.isArray(data)) {
        console.log('✅ Setting brands (array):', data);
        setBrands(data);
      } else if (data.data && Array.isArray(data.data)) {
        console.log('✅ Setting brands (data.data):', data.data);
        setBrands(data.data);
      } else {
        console.error('❌ Unexpected brands response format:', data);
        setBrands([]);
      }
    } catch (err) {
      console.error('❌ Error fetching brands:', err);
      setBrands([]);
    }
  };

  const fetchSuppliers = async () => {
    const token = localStorage.getItem('adminToken');
    try {
      const res = await fetch('http://localhost:5000/api/admin/suppliers', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setSuppliers(data.suppliers || []);
      }
    } catch (err) {
      console.error('Error fetching suppliers:', err);
    }
  };

  // ============================================================
  // COLUMNS
  // ============================================================
  const columns = [
    {
      key: 'serial',
      header: '#',
      width: '50px',
      render: (p: ProductWithDetails) => (
        <span style={{ color: '#999', fontSize: '13px', fontWeight: '600' }}>
          {p.serialNumber || 0}
        </span>
      )
    },
    {
      key: 'image',
      header: 'Image',
      width: '70px',
      render: (p: ProductWithDetails) => (
        p.image_url ? (
          <img 
            src={p.image_url} 
            alt={p.product_name} 
            style={{ 
              width: '50px', 
              height: '50px', 
              objectFit: 'cover', 
              borderRadius: '8px' 
            }}
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : (
          <div style={{ 
            width: '50px', 
            height: '50px', 
            backgroundColor: '#f0f0f0', 
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '20px'
          }}>
            🖼️
          </div>
        )
      )
    },
    { 
      key: 'product_name', 
      header: 'Product',
      render: (p: ProductWithDetails) => (
        <div>
          <div style={{ fontWeight: '500', fontSize: '14px' }}>{p.product_name || 'N/A'}</div>
          {p.description && (
            <div style={{ fontSize: '12px', color: '#999' }}>
              {p.description.substring(0, 50)}...
            </div>
          )}
          {p.created_at && (
            <div style={{ fontSize: '10px', color: '#bbb', marginTop: '2px' }}>
              Added: {new Date(p.created_at).toLocaleDateString()}
            </div>
          )}
        </div>
      )
    },
    { 
      key: 'variants',
      header: 'Variants',
      render: (p: ProductWithDetails) => {
        if (!p.variations || p.variations.length === 0) {
          return <span style={{ color: '#999', fontSize: '12px' }}>No variants</span>;
        }

        return (
          <div style={{ fontSize: '12px' }}>
            {p.variations.map((v, index) => {
              const stock = getStockQuantity(v) || 0;
              const price = typeof v.price === 'string' ? parseFloat(v.price) : Number(v.price);
              
              return (
                <div 
                  key={index} 
                  style={{ 
                    padding: '2px 0',
                    borderBottom: index < p.variations!.length - 1 ? '1px solid #f0f0f0' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    flexWrap: 'wrap'
                  }}
                >
                  <span style={{ fontWeight: '500', fontSize: '12px' }}>
                    {v.size || 'Default'}
                    {v.color && ` (${v.color})`}
                  </span>
                  <span style={{ color: '#ff6b8b', fontSize: '12px' }}>
                    {formatPrice(isNaN(price) ? 0 : price)}
                  </span>
                  <span style={{ 
                    color: stock > 10 ? '#2ecc71' : stock > 0 ? '#f39c12' : '#e74c3c',
                    fontSize: '12px',
                    fontWeight: 'bold'
                  }}>
                    ({stock})
                  </span>
                </div>
              );
            })}
          </div>
        );
      }
    },
    { 
      key: 'brand_name', 
      header: 'Brand',
      render: (p: ProductWithDetails) => <span style={{ fontSize: '13px' }}>{p.brand_name || '-'}</span>
    },
    { 
      key: 'original_price', 
      header: 'Original Price',
      width: '120px',
      render: (p: ProductWithDetails) => {
        const originalPrice = Number(p.original_price || p.price) || 0;
        return (
          <span style={{ 
            fontWeight: '600', 
            color: '#6b7280',
            fontSize: '13px'
          }}>
            ${originalPrice.toFixed(2)}
          </span>
        );
      }
    },
    { 
      key: 'selling_price', 
      header: 'Selling Price',
      width: '100px',
      render: (p: ProductWithDetails) => {
        if (p.variations && p.variations.length > 0) {
          const prices = p.variations.map(v => Number(v.price)).filter(p => p > 0);
          if (prices.length > 0) {
            const minPrice = Math.min(...prices);
            const maxPrice = Math.max(...prices);
            if (minPrice === maxPrice) {
              return <span style={{ color: '#ff6b8b', fontWeight: 'bold' }}>${minPrice.toFixed(2)}</span>;
            } else {
              return <span style={{ color: '#ff6b8b', fontWeight: 'bold' }}>${minPrice.toFixed(2)} - ${maxPrice.toFixed(2)}</span>;
            }
          }
        }
        const price = Number(p.price) || 0;
        return <span style={{ fontWeight: 'bold' }}>${price.toFixed(2)}</span>;
      }
    },
    {
      key: 'stock_quantity',
      header: 'Total Stock',
      width: '80px',
      render: (p: ProductWithDetails) => {
        let totalStock = 0;
        if (p.variations && p.variations.length > 0) {
          totalStock = p.variations.reduce((sum, v) => sum + (getStockQuantity(v) || 0), 0);
        } else {
          totalStock = getStockQuantity(p) || 0;
        }
        return (
          <span style={{
            color: totalStock > 10 ? '#2ecc71' : totalStock > 0 ? '#f39c12' : '#e74c3c',
            fontWeight: 'bold'
          }}>
            {isNaN(totalStock) ? 0 : totalStock}
          </span>
        );
      }
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (p: ProductWithDetails) => (
        <StatusBadge status={p.is_active ? 'active' : 'inactive'} type="product" />
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p: ProductWithDetails) => (
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            onClick={() => handleEditProduct(p)}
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
            ✏️ Edit
          </button>
          
          {p.is_active ? (
            <button
              onClick={() => handleDeactivateProduct(p.product_id)}
              style={{
                padding: '4px 10px',
                background: '#f39c12',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
              title="Hide from customers"
            >
              ⛔ Deactivate
            </button>
          ) : (
            <button
              onClick={() => handleActivateProduct(p.product_id)}
              style={{
                padding: '4px 10px',
                background: '#2ecc71',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
              title="Show to customers"
            >
              ✅ Activate
            </button>
          )}
        </div>
      )
    }
  ];

  // Filtered Products
  const filteredProducts = products
    .filter(product => {
      const searchLower = searchTerm.toLowerCase().trim();
      const matchesSearch = searchTerm === '' || 
        (product.product_name && product.product_name.toLowerCase().includes(searchLower)) ||
        (product.brand_name && product.brand_name.toLowerCase().includes(searchLower));
      
      let matchesStatus = true;
      if (filterStatus === 'active') {
        matchesStatus = product.is_active === true;
      } else if (filterStatus === 'inactive') {
        matchesStatus = product.is_active === false;
      }
      
      return matchesSearch && matchesStatus;
    })
    .map((product, index, filteredArray) => {
      const serialNumber = filteredArray.length - index;
      return {
        ...product,
        serialNumber: serialNumber
      };
    });

  // Loading & Error States
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <Spinner size={40} />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <div style={{ fontSize: '48px', marginBottom: '20px' }}>⚠️</div>
        <h2 style={{ color: '#e74c3c' }}>{error}</h2>
        <Button onClick={() => fetchData(true)} style={{ marginTop: '20px' }}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div>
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
          <h1 style={{ fontSize: '24px', marginBottom: '5px', color: '#333' }}>📦 Products</h1>
          <p style={{ color: '#666' }}>Manage your product inventory ({totalProducts} products)</p>
        </div>
        <Button onClick={handleAddProduct}>
          ➕ Add Product
        </Button>
      </div>

      {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '15px',
        marginBottom: '25px'
      }}>
        <StatsCard 
          title="Total Products" 
          value={totalProducts} 
          icon="📦" 
          color="#3498db"
          format="number"
          subtitle={`${formatNumber(totalStock)} units in stock`}
        />
        <StatsCard 
          title="Active Products" 
          value={activeProducts} 
          icon="✅" 
          color="#2ecc71"
          format="number"
          subtitle={`${activeProducts > 0 ? Math.round((activeProducts / totalProducts) * 100) : 0}% of total`}
        />
        <StatsCard 
          title="Inactive Products" 
          value={inactiveProducts} 
          icon="⛔" 
          color="#e74c3c"
          format="number"
          subtitle={`${inactiveProducts > 0 ? Math.round((inactiveProducts / totalProducts) * 100) : 0}% of total`}
        />
        <StatsCard 
          title="Avg Stock / Product" 
          value={totalProducts > 0 ? Math.round(totalStock / totalProducts) : 0} 
          icon="📊" 
          color="#9b59b6"
          format="number"
          subtitle="Average units per product"
        />
      </div>

      {/* TableControls - WITH SEARCH AND BRAND FILTER */}
      <TableControls
        searchValue={searchInput}
        onSearchChange={handleSearchInputChange}
        searchPlaceholder="Search products by name, brand..."
        onSearchClear={handleSearchClear}
        totalItems={totalItems}
        currentPage={page - 1}
        itemsPerPage={limit}
        extraActions={
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* ✅ Search Button */}
            <button
              onClick={handleSearchSubmit}
              style={{
                padding: '8px 16px',
                background: '#0f7a87',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '500'
              }}
            >
              🔍 Search
            </button>
            
            {/* Brand Filter - No product_count */}
<select
  value={filterBrand}
  onChange={(e) => handleBrandFilterChange(e.target.value)}
  style={{
    padding: '8px 12px',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    fontSize: '13px',
    background: 'white',
    cursor: 'pointer',
    outline: 'none',
    minWidth: '140px'
  }}
>
  <option value="">All Brands</option>
  {brands.map((brand) => (
    <option key={brand.brand_id} value={String(brand.brand_id)}>
      {brand.brand_name}
    </option>
  ))}
</select>
       
            
            <span style={{ fontSize: '13px', color: '#666' }}>Status:</span>
            <select
              value={filterStatus}
              onChange={(e) => handleFilterStatusChange(e.target.value as FilterStatus)}
              style={{
                padding: '8px 12px',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                fontSize: '13px',
                background: 'white',
                cursor: 'pointer',
                outline: 'none',
                minWidth: '120px'
              }}
            >
              <option value="all">📋 All</option>
              <option value="active">✅ Active</option>
              <option value="inactive">⛔ Inactive</option>
            </select>
          </div>
        }
      />

      {/* Data Table */}
      <DataTable 
        data={filteredProducts} 
        columns={columns} 
        emptyMessage={searchTerm ? 'No products match your search' : 'No products found'} 
      />

      {/* Load More Button */}
      {hasMore && products.length > 0 && (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <button
            onClick={handleLoadMore}
            disabled={loadingMore}
            style={{
              padding: '12px 40px',
              background: loadingMore ? '#f1f3f5' : '#0f7a87',
              color: loadingMore ? '#adb5bd' : 'white',
              border: 'none',
              borderRadius: '10px',
              cursor: loadingMore ? 'not-allowed' : 'pointer',
              fontSize: '15px',
              fontWeight: '500',
              transition: 'all 0.3s ease',
              boxShadow: loadingMore ? 'none' : '0 4px 12px rgba(15, 122, 135, 0.25)'
            }}
            onMouseEnter={(e) => {
              if (!loadingMore) {
                e.currentTarget.style.background = '#0a5e68';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }
            }}
            onMouseLeave={(e) => {
              if (!loadingMore) {
                e.currentTarget.style.background = '#0f7a87';
                e.currentTarget.style.transform = 'translateY(0)';
              }
            }}
          >
            {loadingMore ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Spinner size={20} /> Loading...
              </span>
            ) : (
              '📦 Load More Products'
            )}
          </button>
          <p style={{ fontSize: '12px', color: '#999', marginTop: '8px' }}>
            Showing {products.length} of {totalItems} products
          </p>
        </div>
      )}

      {/* No More Products */}
      {!hasMore && products.length > 0 && (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <p style={{ color: '#999', fontSize: '14px' }}>
            ✅ All {totalItems} products loaded
          </p>
        </div>
      )}
      
    {/* ============================================================
    ADD/EDIT PRODUCT MODAL
    ============================================================ */}
    <Modal 
      isOpen={showModal} 
      onClose={() => {
        resetForm();
        setShowModal(false);
      }} 
      title={editingProduct ? '✏️ Edit Product' : '➕ Add New Product'} 
      maxWidth="700px"
    >
      <form onSubmit={handleSubmit}>
        {/* 1️⃣ Product Name */}
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
            Product Name <span style={{ color: '#e74c3c' }}>*</span>
          </label>
          <input
            type="text"
            value={formData.product_name}
            onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
            placeholder="Enter product name"
            required
            style={{
              width: '100%',
              padding: '10px',
              border: '1px solid #ddd',
              borderRadius: '8px',
              fontSize: '14px'
            }}
          />
        </div>

        {/* ✅ 2️⃣ Categories Selection */}
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
            Categories <span style={{ color: '#e74c3c' }}>*</span>
            <span style={{ color: '#999', fontSize: '12px', marginLeft: '8px' }}>
              (Select one or more)
            </span>
          </label>
          
          {/* Debug: Show categories count */}
          <div style={{ fontSize: '12px', color: '#999', marginBottom: '8px' }}>
            {categories.length} categories available
          </div>
          
          {/* Selected categories as tags */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px', minHeight: '36px', alignItems: 'center' }}>
            {selectedCategories.map((id) => {
              const cat = categories.find(c => c.category_id === id);
              return cat ? (
                <span key={id} style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 12px',
                  background: '#ff6b8b20',
                  color: '#ff6b8b',
                  borderRadius: '20px',
                  fontSize: '13px',
                  fontWeight: '500'
                }}>
                  {cat.category_name}
                  <button
                    type="button"
                    onClick={() => setSelectedCategories(prev => prev.filter(cid => cid !== cat.category_id))}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#ff6b8b',
                      cursor: 'pointer',
                      fontSize: '14px',
                      padding: '0 2px',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    ✕
                  </button>
                </span>
              ) : null;
            })}
            {selectedCategories.length === 0 && (
              <span style={{ color: '#999', fontSize: '13px' }}>No categories selected</span>
            )}
          </div>

          {/* Category buttons */}
          {categories.length === 0 ? (
            <div style={{ 
              padding: '12px', 
              backgroundColor: '#fff3cd', 
              borderRadius: '8px',
              color: '#856404',
              fontSize: '13px'
            }}>
              ⚠️ No categories found. Please add categories to your database.
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {categories.map((cat) => (
                <button
                  key={cat.category_id}
                  type="button"
                  onClick={() => {
                    setSelectedCategories(prev =>
                      prev.includes(cat.category_id)
                        ? prev.filter(id => id !== cat.category_id)
                        : [...prev, cat.category_id]
                    );
                  }}
                  style={{
                    padding: '6px 16px',
                    borderRadius: '20px',
                    border: selectedCategories.includes(cat.category_id) 
                      ? '2px solid #ff6b8b' 
                      : '1px solid #ddd',
                    background: selectedCategories.includes(cat.category_id) 
                      ? '#ff6b8b' 
                      : 'white',
                    color: selectedCategories.includes(cat.category_id) 
                      ? 'white' 
                      : '#666',
                    cursor: 'pointer',
                    fontSize: '13px',
                    transition: 'all 0.2s ease',
                    fontWeight: selectedCategories.includes(cat.category_id) ? '500' : '400'
                  }}
                  onMouseEnter={(e) => {
                    if (!selectedCategories.includes(cat.category_id)) {
                      e.currentTarget.style.background = '#f5f5f5';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!selectedCategories.includes(cat.category_id)) {
                      e.currentTarget.style.background = 'white';
                    }
                  }}
                >
                  {cat.category_name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 3️⃣ Original Price */}
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
            Original Price ($) <span style={{ color: '#e74c3c' }}>*</span>
            <span style={{ color: '#999', fontSize: '12px', marginLeft: '8px' }}>
              (Base price for the product)
            </span>
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={formData.original_price}
            onChange={(e) => setFormData({ ...formData, original_price: e.target.value })}
            placeholder="0.00"
            required
            style={{
              width: '100%',
              padding: '10px',
              border: '1px solid #ddd',
              borderRadius: '8px',
              fontSize: '14px'
            }}
          />
        </div>

        {/* 4️⃣ Variant (Size) - Optional */}
        <div style={{ marginBottom: '15px', borderTop: '2px solid #f0f0f0', paddingTop: '15px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <label style={{ fontWeight: '500', fontSize: '14px' }}>
              📦 Variants (Size / Color) <span style={{ color: '#999', fontSize: '12px' }}>(Optional)</span>
            </label>
            <button
              type="button"
              onClick={addVariation}
              style={{
                padding: '6px 14px',
                background: '#3498db',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              + Add Variant
            </button>
          </div>

          {/* Variant Table Header */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 0.8fr 0.8fr 0.8fr 0.3fr',
            gap: '8px',
            padding: '6px 10px',
            backgroundColor: '#f0f0f0',
            borderRadius: '6px',
            fontWeight: 'bold',
            fontSize: '12px',
            color: '#666',
            marginBottom: '8px'
          }}>
            <span>Size (e.g., 50ml)</span>
            <span>Color</span>
            <span>Price ($) <span style={{ color: '#999', fontSize: '10px' }}>(0 = use original)</span></span>
            <span>Stock</span>
            <span></span>
          </div>

          {variations.map((variant, index) => (
            <div key={index} style={{
              display: 'grid',
              gridTemplateColumns: '1fr 0.8fr 0.8fr 0.8fr 0.3fr',
              gap: '8px',
              padding: '6px 10px',
              backgroundColor: '#f8f9fa',
              borderRadius: '6px',
              marginBottom: '6px',
              alignItems: 'center'
            }}>
              <input
                type="text"
                placeholder="e.g., 50ml"
                value={variant.size}
                onChange={(e) => updateVariation(index, 'size', e.target.value)}
                style={{
                  padding: '8px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '13px'
                }}
              />
              <input
                type="text"
                placeholder="e.g., Gold"
                value={variant.color}
                onChange={(e) => updateVariation(index, 'color', e.target.value)}
                style={{
                  padding: '8px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '13px'
                }}
              />
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={variant.price || ''}
                onChange={(e) => updateVariation(index, 'price', parseFloat(e.target.value) || 0)}
                style={{
                  padding: '8px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '13px'
                }}
              />
              <input
                type="number"
                placeholder="0"
                value={variant.stock || ''}
                onChange={(e) => updateVariation(index, 'stock', parseInt(e.target.value) || 0)}
                style={{
                  padding: '8px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '13px'
                }}
              />
              {variations.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeVariation(index)}
                  style={{
                    padding: '4px 8px',
                    background: '#e74c3c',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                  title="Remove variant"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          
          {variations.length === 0 && (
            <div style={{ textAlign: 'center', padding: '15px', color: '#999', fontSize: '13px' }}>
              No variants. Click "Add Variant" to add different sizes or colors.
            </div>
          )}
        </div>

        {/* 5️⃣ Product Image */}
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
            Product Image
          </label>
          <div style={{
            border: '2px dashed #ddd',
            borderRadius: '8px',
            padding: '20px',
            textAlign: 'center',
            backgroundColor: '#fafafa',
            cursor: 'pointer',
            transition: 'border-color 0.3s'
          }}
          onClick={() => fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageSelectForProduct}
              accept="image/*"
              style={{ display: 'none' }}
            />
            {imagePreview ? (
              <div>
                <img 
                  src={imagePreview} 
                  alt="Product" 
                  style={{
                    maxWidth: '200px',
                    maxHeight: '150px',
                    borderRadius: '8px',
                    marginBottom: '10px',
                    objectFit: 'contain'
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
                  <span style={{ color: '#2ecc71' }}>✅ Image uploaded</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeImage();
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#e74c3c',
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: '40px', marginBottom: '10px' }}>🖼️</div>
                <p style={{ color: '#666' }}>Click to upload product image</p>
                <p style={{ fontSize: '12px', color: '#999' }}>JPEG, PNG, WEBP, GIF (Max 5MB)</p>
              </div>
            )}
          </div>
        </div>

        {/* 6️⃣ Brand & Supplier */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
              Brand
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <select
                value={formData.brand_id}
                onChange={(e) => setFormData({ ...formData, brand_id: e.target.value })}
                style={{
                  flex: 1,
                  padding: '10px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px',
                  background: 'white'
                }}
              >
                <option value="">Select Brand</option>
                {brands && brands.length > 0 ? (
                  brands.map((brand) => (
                    <option key={brand.brand_id} value={brand.brand_id}>
                      {brand.brand_name}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>No brands available</option>
                )}
              </select>
              <button
                type="button"
                onClick={() => setShowNewBrandModal(true)}
                style={{
                  padding: '10px 16px',
                  background: '#2ecc71',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  whiteSpace: 'nowrap'
                }}
                title="Add New Brand"
              >
                ➕
              </button>
            </div>
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
              Supplier
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <select
                value={formData.supplier_id}
                onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                style={{
                  flex: 1,
                  padding: '10px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px',
                  background: 'white'
                }}
              >
                <option value="">Select Supplier</option>
                {suppliers && suppliers.length > 0 ? (
                  suppliers.map((supplier) => (
                    <option key={supplier.supplier_id} value={supplier.supplier_id}>
                      {supplier.supplier_name}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>No suppliers available</option>
                )}
              </select>
              <button
                type="button"
                onClick={() => setShowNewSupplierModal(true)}
                style={{
                  padding: '10px 16px',
                  background: '#2ecc71',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  whiteSpace: 'nowrap'
                }}
                title="Add New Supplier"
              >
                ➕
              </button>
            </div>
          </div>
        </div>

        {/* 7️⃣ Description */}
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
            Description
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Enter product description"
            rows={3}
            style={{
              width: '100%',
              padding: '10px',
              border: '1px solid #ddd',
              borderRadius: '8px',
              fontSize: '14px',
              fontFamily: 'inherit'
            }}
          />
        </div>

        {/* 8️⃣ Active Checkbox */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              style={{ width: '18px', height: '18px', accentColor: '#ff6b8b' }}
            />
            <span style={{ fontSize: '14px' }}>Active</span>
          </label>
        </div>

        {/* Submit Buttons */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
          <Button type="submit">
            {editingProduct ? 'Update Product' : 'Add Product'}
          </Button>
          <Button variant="secondary" onClick={() => {
            resetForm();
            setShowModal(false);
          }}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>

      {/* Image Management Modal */}
      <Modal isOpen={showImageModal} onClose={() => setShowImageModal(false)} title={`🖼️ Images for ${imageProduct?.product_name}`} maxWidth="700px">
        {imageProduct && (
          <>
            <div style={{
              border: '2px dashed #ddd',
              borderRadius: '12px',
              padding: '20px',
              textAlign: 'center',
              marginBottom: '20px',
              backgroundColor: '#fafafa'
            }}>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageSelect}
                style={{ display: 'none' }}
                id="image-upload-input"
              />
              <label htmlFor="image-upload-input" style={{ cursor: 'pointer' }}>
                <div style={{ fontSize: '48px', marginBottom: '10px' }}>📤</div>
                <p style={{ color: '#666' }}>Click to select images to upload</p>
                <p style={{ fontSize: '12px', color: '#999' }}>JPEG, PNG, WEBP, GIF (Max 5MB each)</p>
              </label>

              {imagePreviews.length > 0 && (
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '15px', justifyContent: 'center' }}>
                  {imagePreviews.map((preview, index) => (
                    <div key={index} style={{ position: 'relative' }}>
                      <img 
                        src={preview} 
                        alt={`Preview ${index + 1}`}
                        style={{
                          width: '80px',
                          height: '80px',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          border: '1px solid #ddd'
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}

              {imageFiles.length > 0 && (
                <Button
                  onClick={uploadImages}
                  disabled={uploadingImages}
                  style={{ marginTop: '15px' }}
                >
                  {uploadingImages ? 'Uploading...' : `Upload ${imageFiles.length} Images`}
                </Button>
              )}
            </div>

            <h3 style={{ marginBottom: '10px' }}>Existing Images</h3>
            {productImages.length === 0 ? (
              <p style={{ color: '#999', textAlign: 'center', padding: '20px' }}>
                No images found for this product
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '15px' }}>
                {productImages.map((img) => (
                  <div key={img.image_id} style={{
                    border: img.is_primary ? '3px solid #ff6b8b' : '1px solid #ddd',
                    borderRadius: '12px',
                    padding: '10px',
                    textAlign: 'center',
                    position: 'relative',
                    backgroundColor: 'white'
                  }}>
                    <img 
                      src={img.image_url} 
                      alt="Product" 
                      style={{
                        width: '100%',
                        height: '120px',
                        objectFit: 'cover',
                        borderRadius: '8px'
                      }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                    {img.is_primary && (
                      <div style={{
                        position: 'absolute',
                        top: '5px',
                        right: '5px',
                        background: '#ff6b8b',
                        color: 'white',
                        padding: '2px 8px',
                        borderRadius: '10px',
                        fontSize: '10px',
                        fontWeight: 'bold'
                      }}>
                        ★ Primary
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '4px', marginTop: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                      {!img.is_primary && (
                        <Button 
                          size="sm" 
                          onClick={() => setPrimaryImage(img.image_id)}
                          style={{ fontSize: '10px', padding: '2px 8px' }}
                        >
                          Set Primary
                        </Button>
                      )}
                      <Button 
                        size="sm" 
                        variant="danger" 
                        onClick={() => deleteImage(img.image_id)}
                        style={{ fontSize: '10px', padding: '2px 8px' }}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Modal>

      {/* Add New Brand Modal */}
      <Modal isOpen={showNewBrandModal} onClose={() => setShowNewBrandModal(false)} title="➕ Add New Brand" maxWidth="450px">
        <form onSubmit={(e) => { e.preventDefault(); createBrand(); }}>
          <Input
            label="Brand Name"
            value={newBrandName}
            onChange={(e) => setNewBrandName(e.target.value)}
            required
            placeholder="Enter brand name"
          />
          <Input
            label="Description"
            type="textarea"
            value={newBrandDescription}
            onChange={(e) => setNewBrandDescription(e.target.value)}
            placeholder="Enter brand description (optional)"
            rows={2}
          />
          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <Button type="submit" disabled={addingBrand}>
              {addingBrand ? 'Creating...' : 'Create Brand'}
            </Button>
            <Button variant="secondary" onClick={() => setShowNewBrandModal(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add New Supplier Modal */}
      <Modal isOpen={showNewSupplierModal} onClose={() => setShowNewSupplierModal(false)} title="➕ Add New Supplier" maxWidth="450px">
        <form onSubmit={(e) => { e.preventDefault(); createSupplier(); }}>
          <Input
            label="Supplier Name"
            value={newSupplierName}
            onChange={(e) => setNewSupplierName(e.target.value)}
            required
            placeholder="Enter supplier name"
          />
          <Input
            label="Contact Number"
            value={newSupplierContactNumber}
            onChange={(e) => setNewSupplierContactNumber(e.target.value)}
            placeholder="Enter contact number"
          />
          <Input
            label="Email"
            type="email"
            value={newSupplierEmail}
            onChange={(e) => setNewSupplierEmail(e.target.value)}
            placeholder="Enter email address"
          />
          <Input
            label="Address"
            type="textarea"
            value={newSupplierAddress}
            onChange={(e) => setNewSupplierAddress(e.target.value)}
            placeholder="Enter address"
            rows={2}
          />
          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <Button type="submit" disabled={addingSupplier}>
              {addingSupplier ? 'Creating...' : 'Create Supplier'}
            </Button>
            <Button variant="secondary" onClick={() => setShowNewSupplierModal(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
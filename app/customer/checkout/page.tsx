'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { formatPrice } from '@/utils/currency';

interface CartItem {
  cart_item_id: number;
  variant_id: number;
  quantity: number;
  product_name: string;
  price: number;
  image_url: string;
  color?: string;
  size?: string;
}

interface PaymentMethod {
  id: number;
  method_name: string;
  display_name: string;
  account_name: string;
  account_number: string;
  phone_number: string;
  qr_code_url: string;
  instructions: string;
  is_active: boolean;
  available_cities: string[];
  requires_verification: boolean;
}

interface UserProfile {
  customer_name: string;
  email: string;
  phone_number: string;
  address: string;
}

// Myanmar cities
const MYANMAR_CITIES = [
  'Yangon',
  'Mandalay', 
  'Naypyidaw',
  'Bago',
  'Hpa-An',
  'Mawlamyine',
  'Sittwe',
  'Pathein',
  'Taunggyi',
  'Myitkyina',
  'Lashio',
  'Monywa',
  'Meiktila',
  'Pyin Oo Lwin',
  'Loikaw',
  'Hakha',
  'Magway',
  'Sagaing',
  'Pakokku',
  'Kalay',
  'Other'
];

// Define COD cities (only these 3 cities can use COD)
const COD_CITIES = ['Yangon', 'Mandalay', 'Naypyidaw'];

// Fallback payment methods if API fails
const DEFAULT_PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 1,
    method_name: 'kpay',
    display_name: 'KPay',
    account_name: 'My Store',
    account_number: '09-772654376',
    phone_number: '09-772654376',
    qr_code_url: '/images/kpay-qr.png',
    instructions: 'Scan QR code or send to KPay number above',
    is_active: true,
    available_cities: [],
    requires_verification: true
  },
  {
    id: 2,
    method_name: 'wavepay',
    display_name: 'WavePay',
    account_name: 'My Store',
    account_number: '09-772654376',
    phone_number: '09-772654376',
    qr_code_url: '/images/wavepay-qr.png',
    instructions: 'Scan QR code or send to WavePay number above',
    is_active: true,
    available_cities: [],
    requires_verification: true
  },
  {
    id: 3,
    method_name: 'cash_on_delivery',
    display_name: 'Cash on Delivery (COD)',
    account_name: 'N/A',
    account_number: 'N/A',
    phone_number: '',
    qr_code_url: '',
    instructions: 'Pay when you receive your order',
    is_active: true,
    available_cities: COD_CITIES,
    requires_verification: false
  }
];

export default function CheckoutPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [profile, setProfile] = useState<UserProfile>({
    customer_name: '',
    email: '',
    phone_number: '',
    address: ''
  });

  // Modal state
  const [modal, setModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'info' as 'info' | 'success' | 'error' | 'warning',
    onConfirm: null as (() => void) | null
  });

  // ✅ Payment methods state - will be populated from API
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(DEFAULT_PAYMENT_METHODS);
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<number | null>(null);
  const [selectedMethodName, setSelectedMethodName] = useState<string>('');
  const [paymentMethodsLoading, setPaymentMethodsLoading] = useState(true);

  const [transactionId, setTransactionId] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [verificationError, setVerificationError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [shippingInfo, setShippingInfo] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    notes: ''
  });

  const [saveInfo, setSaveInfo] = useState(true);

  // Show modal function
  const showModal = (title: string, message: string, type: 'info' | 'success' | 'error' | 'warning' = 'info', onConfirm?: () => void) => {
    setModal({
      isOpen: true,
      title,
      message,
      type,
      onConfirm: onConfirm || null
    });
  };

  // Close modal function
  const closeModal = () => {
    setModal({
      ...modal,
      isOpen: false
    });
  };

  // Handle modal confirm
  const handleConfirm = () => {
    if (modal.onConfirm) {
      modal.onConfirm();
    }
    closeModal();
  };

  const compressImage = (file: File, maxWidth = 600, maxHeight = 600, quality = 0.5): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
          if (height > maxHeight) {
            width = (width * maxHeight) / height;
            height = maxHeight;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(compressedDataUrl);
        };
        img.onerror = reject;
      };
      reader.onerror = reject;
    });
  };

  useEffect(() => {
    const token = localStorage.getItem('customerToken');
    if (!token) {
      router.push('/customer/login');
      return;
    }
    fetchCheckoutData();
    fetchPaymentMethods(); // ✅ Fetch payment methods from API
  }, []);

// ✅ FETCH PAYMENT METHODS FROM API
const fetchPaymentMethods = async () => {
  try {
    setPaymentMethodsLoading(true);
    const response = await fetch('http://localhost:5000/api/customer/payment/methods');
    
    if (response.ok) {
      const data = await response.json();
      console.log('📦 Raw API response:', data);
      
      if (data.success && data.methods && data.methods.length > 0) {
        const methods = data.methods.map((m: any) => {
          const methodName = m.method_name.toLowerCase();
          const isCOD = methodName === 'cash_on_delivery';
          
          return {
            id: m.id,
            method_name: methodName,
            display_name: m.method_name,
            account_name: m.account_name || 'My Store',
            account_number: m.account_number || '',
            phone_number: m.phone_number || '',
            qr_code_url: m.qr_code_url || '',
            instructions: m.instructions || 'Scan QR code to pay',
            is_active: m.is_active === 1,
            available_cities: m.available_cities || [],
            // ✅ COD does NOT require verification
            requires_verification: !isCOD
          };
        });
        
        console.log('📦 Mapped methods:', methods);
        setPaymentMethods(methods);
        
        if (methods.length > 0) {
          setSelectedPaymentMethodId(methods[0].id);
          setSelectedMethodName(methods[0].method_name);
        }
        return;
      }
    }
    
    // Fallback
    console.log('⚠️ Using fallback payment methods');
    setPaymentMethods(DEFAULT_PAYMENT_METHODS);
    setSelectedPaymentMethodId(DEFAULT_PAYMENT_METHODS[0].id);
    setSelectedMethodName(DEFAULT_PAYMENT_METHODS[0].method_name);
    
  } catch (error) {
    console.error('❌ Error fetching payment methods:', error);
    setPaymentMethods(DEFAULT_PAYMENT_METHODS);
    setSelectedPaymentMethodId(DEFAULT_PAYMENT_METHODS[0].id);
    setSelectedMethodName(DEFAULT_PAYMENT_METHODS[0].method_name);
  } finally {
    setPaymentMethodsLoading(false);
  }
};
  const fetchCheckoutData = async () => {
    const token = localStorage.getItem('customerToken');
    try {
      const cartRes = await fetch('http://localhost:5000/api/customer/cart', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const cartData = await cartRes.json();
      setCartItems(cartData.items || []);

      const profileRes = await fetch('http://localhost:5000/api/customer/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const profileData = await profileRes.json();
      setProfile(profileData);

      setShippingInfo({
        fullName: profileData.customer_name || '',
        email: profileData.email || '',
        phone: profileData.phone_number || '',
        address: profileData.address || '',
        city: '',
        notes: ''
      });

    } catch (error) {
      console.error('Error fetching checkout data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    if (name === 'city') {
      setShippingInfo(prev => ({ ...prev, [name]: value }));
      
      const availableMethods = getAvailablePaymentMethodsForCity(value);
      
      if (availableMethods.length > 0) {
        const codMethod = availableMethods.find(m => m.method_name === 'cash_on_delivery');
        if (codMethod) {
          setSelectedPaymentMethodId(codMethod.id);
          setSelectedMethodName(codMethod.method_name);
        } else {
          setSelectedPaymentMethodId(availableMethods[0].id);
          setSelectedMethodName(availableMethods[0].method_name);
        }
      } else {
        setSelectedPaymentMethodId(null);
        setSelectedMethodName('');
      }
    } else {
      setShippingInfo(prev => ({ ...prev, [name]: value }));
    }
  };

  const isPaymentAvailableInCity = (method: PaymentMethod, city: string) => {
    if (!city) return false;
    if (!method.available_cities || method.available_cities.length === 0) {
      return true;
    }
    return method.available_cities.some(c => c.toLowerCase() === city.toLowerCase());
  };

  const getAvailablePaymentMethodsForCity = (city: string) => {
    if (!city) return [];
    return paymentMethods.filter(m => 
      m.is_active && isPaymentAvailableInCity(m, city)
    );
  };

  const getAvailablePaymentMethods = () => {
    if (!shippingInfo.city) {
      return paymentMethods.filter(m => m.is_active);
    }
    return getAvailablePaymentMethodsForCity(shippingInfo.city);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        setVerificationError('Please upload a valid image (JPG, PNG, WEBP)');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        setVerificationError('File size must be less than 5MB');
        return;
      }
      
      setScreenshotFile(file);
      setVerificationError('');
      
      const reader = new FileReader();
      reader.onload = () => {
        setScreenshotPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeScreenshot = () => {
    setScreenshotFile(null);
    setScreenshotPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const shipping = subtotal > 150000 ? 0 : 5000;
  const tax = subtotal * 0.05;
  const total = subtotal + shipping + tax;

const placeOrder = async () => {
  // Validate shipping info
  if (!shippingInfo.fullName || !shippingInfo.address || !shippingInfo.phone) {
    showModal('Missing Information', 'Please fill in all required shipping fields.', 'warning');
    return;
  }

  if (!shippingInfo.city) {
    showModal('Missing Information', 'Please select your city.', 'warning');
    return;
  }

  if (!selectedPaymentMethodId) {
    showModal('Missing Information', 'Please select a payment method.', 'warning');
    return;
  }

  const selectedMethod = paymentMethods.find(m => m.id === selectedPaymentMethodId);
  if (!selectedMethod) {
    showModal('Error', 'Please select a valid payment method.', 'error');
    return;
  }

  if (!isPaymentAvailableInCity(selectedMethod, shippingInfo.city)) {
    showModal(
      'Payment Not Available', 
      `Sorry, ${selectedMethod.display_name} is not available in ${shippingInfo.city}. Please select another payment method.`,
      'warning'
    );
    return;
  }

  const token = localStorage.getItem('customerToken');
  setSubmitting(true);

  try {
    let compressedScreenshot = null;
    
    // ✅ Check if it's COD first
    const isCOD = selectedMethod.method_name === 'cash_on_delivery';
    const isDigital = selectedMethod.method_name === 'kpay' || selectedMethod.method_name === 'wavepay';
    
    // ✅ Only require verification for digital payments
    const requiresVerification = isDigital && !isCOD;
    
    // ✅ If COD, skip verification completely
    if (!isCOD && requiresVerification) {
      if (!transactionId && !screenshotFile) {
        showModal(
          'Verification Required', 
          'Please provide either a Transaction ID or upload a payment screenshot.',
          'warning'
        );
        setSubmitting(false);
        return;
      }
      
      if (screenshotFile) {
        try {
          compressedScreenshot = await compressImage(screenshotFile, 600, 600, 0.5);
        } catch (error) {
          console.error('Error compressing image:', error);
          showModal('Error', 'Failed to process image. Please try a smaller file.', 'error');
          setSubmitting(false);
          return;
        }
      }
    }

    // ✅ For COD, we skip transaction_id and screenshot_url
    const orderData = {
      shipping_info: {
        address: shippingInfo.address,
        phone: shippingInfo.phone,
        city: shippingInfo.city,
        fullName: shippingInfo.fullName,
        email: shippingInfo.email
      },
      payment_method: selectedMethod.method_name,
      items: cartItems.map(item => ({
        variant_id: item.variant_id,
        quantity: item.quantity,
        price: item.price
      })),
      total: total,
      transaction_id: (!isCOD && requiresVerification) ? (transactionId || null) : null,
      screenshot_url: (!isCOD && requiresVerification) ? compressedScreenshot : null,
      save_info: saveInfo,
      notes: shippingInfo.notes
    };

    console.log('📦 Order data being sent:', orderData);

    const response = await fetch('http://localhost:5000/api/customer/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(orderData)
    });

    const data = await response.json();
    console.log('📥 Response from server:', data);

    if (response.ok) {
      showModal('✅ Success!', data.message || 'Order placed successfully!', 'success');
      window.dispatchEvent(new Event('cartUpdated'));
      
      setTimeout(() => {
        if (data.order_id) {
          router.push(`/customer/order-confirmation/${data.order_id}`);
        } else {
          router.push('/customer/orders');
        }
      }, 1500);
    } else {
      showModal('❌ Error', data.message || 'Failed to place order. Please try again.', 'error');
    }
  } catch (error: any) {
    console.error('❌ Error placing order:', error);
    showModal('❌ Error', error.message || 'Failed to place order. Please try again.', 'error');
  } finally {
    setSubmitting(false);
  }
};

  const selectedMethod = paymentMethods.find(m => m.id === selectedPaymentMethodId);
  const availableMethods = getAvailablePaymentMethods();
  const isDigitalPayment = selectedMethod?.method_name === 'kpay' || selectedMethod?.method_name === 'wavepay';

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div>Loading checkout...</div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div style={{ maxWidth: '800px', margin: '80px auto', textAlign: 'center', padding: '40px' }}>
        <div style={{ fontSize: '64px', marginBottom: '20px' }}>🛒</div>
        <h2>Your cart is empty</h2>
        <p style={{ color: '#666', marginBottom: '20px' }}>Add some products to your cart before checking out.</p>
        <Link href="/customer/products" style={{
          display: 'inline-block',
          padding: '12px 30px',
          background: 'linear-gradient(135deg, #ff6b8b 0%, #ff8fab 100%)',
          color: 'white',
          textDecoration: 'none',
          borderRadius: '25px'
        }}>
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <>
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px', flexWrap: 'wrap' }}>
          <button 
            onClick={() => router.back()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              backgroundColor: '#f1f3f5',
              border: '1px solid #e9ecef',
              borderRadius: '20px',
              color: '#495057',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e9ecef'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#f1f3f5'}
          >
            ⬅️ Back to Cart
          </button>
          <h1 style={{ fontSize: '28px', color: '#333', margin: 0 }}>Checkout 📋</h1>
        </div>
        <p style={{ color: '#666', marginBottom: '30px' }}>Complete your order details</p>

        <div className="checkout-grid">
          <div>
            
            {/* SHIPPING INFORMATION */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '15px',
              padding: '25px',
              marginBottom: '20px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
            }}>
              <h2 style={{ fontSize: '18px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span>📍</span> Shipping Information
              </h2>

              <div className="shipping-fields">
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={shippingInfo.fullName}
                    onChange={handleInputChange}
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
                    Email *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={shippingInfo.email}
                    onChange={handleInputChange}
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={shippingInfo.phone}
                    onChange={handleInputChange}
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  />
                </div>
                
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
                    City *
                  </label>
                  <select
                    name="city"
                    value={shippingInfo.city}
                    onChange={handleInputChange}
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px',
                      backgroundColor: 'white'
                    }}
                    required
                  >
                    <option value="">Select your city</option>
                    {MYANMAR_CITIES.map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                  {shippingInfo.city && (
                    <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                      {availableMethods.length === 0 ? (
                        <span style={{ color: '#e74c3c' }}>⚠️ No payment methods available in this city</span>
                      ) : (
                        <span style={{ color: '#2ecc71' }}>✅ {availableMethods.length} payment method(s) available</span>
                      )}
                    </div>
                  )}
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
                    Address *
                  </label>
                  <input
                    type="text"
                    name="address"
                    value={shippingInfo.address}
                    onChange={handleInputChange}
                    placeholder="Street address, building, apartment, etc."
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
                    Order Notes (Optional)
                  </label>
                  <textarea
                    name="notes"
                    value={shippingInfo.notes}
                    onChange={handleInputChange}
                    rows={3}
                    placeholder="Special delivery instructions, landmark, etc."
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px',
                      resize: 'vertical'
                    }}
                  />
                </div>
              </div>
            </div>

            {/* PAYMENT METHOD */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '15px',
              padding: '25px',
              marginBottom: '20px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
            }}>
              <h2 style={{ fontSize: '18px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span>💳</span> Payment Method
              </h2>

              {paymentMethodsLoading ? (
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  Loading payment methods...
                </div>
              ) : !shippingInfo.city ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '30px', 
                  backgroundColor: '#fff3cd', 
                  borderRadius: '10px',
                  color: '#856404'
                }}>
                  <p>Please select your city first to see available payment methods</p>
                </div>
              ) : availableMethods.length === 0 ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '30px', 
                  backgroundColor: '#f8d7da', 
                  borderRadius: '10px',
                  color: '#721c24'
                }}>
                  <p>⚠️ No payment methods available in your city</p>
                  <p style={{ fontSize: '13px', marginTop: '8px' }}>
                    Please contact us for alternative payment options
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {availableMethods.map((method) => {
                    const isCod = method.method_name === 'cash_on_delivery';
                    const isKPay = method.method_name === 'kpay';
                    const isWavePay = method.method_name === 'wavepay';
                    
                    return (
                      <div
                        key={method.id}
                        onClick={() => {
                          setSelectedPaymentMethodId(method.id);
                          setSelectedMethodName(method.method_name);
                        }}
                        style={{
                          padding: '15px',
                          border: selectedPaymentMethodId === method.id ? '2px solid #cca38e' : '1px solid #ddd',
                          borderRadius: '12px',
                          cursor: 'pointer',
                          backgroundColor: selectedPaymentMethodId === method.id ? '#fbf6f3' : 'white',
                          transition: 'all 0.3s'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={selectedPaymentMethodId === method.id}
                            onChange={() => {
                              setSelectedPaymentMethodId(method.id);
                              setSelectedMethodName(method.method_name);
                            }}
                            style={{ accentColor: '#cca38e' }}
                          />
                          <div style={{ flex: 1, minWidth: '150px' }}>
                            <strong style={{ fontSize: '16px' }}>
                              {isCod ? '💵' : isKPay ? '🏦' : isWavePay ? '📱' : '💳'} {method.display_name}
                            </strong>
                            {isCod && (
                              <span style={{ 
                                marginLeft: '10px',
                                fontSize: '11px',
                                backgroundColor: '#d4edda',
                                color: '#155724',
                                padding: '2px 10px',
                                borderRadius: '12px'
                              }}>
                                Pay on Delivery
                              </span>
                            )}
                            {!isCod && (
                              <span style={{ 
                                marginLeft: '10px',
                                fontSize: '11px',
                                backgroundColor: '#fff3cd',
                                color: '#856404',
                                padding: '2px 10px',
                                borderRadius: '12px'
                              }}>
                                Online Payment
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '12px', color: '#888' }}>
                            {isCod ? (
                              <span style={{ color: '#2ecc71' }}>✅ Available in your city</span>
                            ) : (
                              <span>🌐 Available everywhere</span>
                            )}
                          </div>
                        </div>

                        {selectedPaymentMethodId === method.id && (
                          <div style={{ 
                            marginTop: '15px', 
                            padding: '15px', 
                            backgroundColor: '#f8f9fa', 
                            borderRadius: '10px'
                          }}>
                            {isCod ? (
                              <div>
                                <h4 style={{ marginBottom: '8px', color: '#333' }}>💵 Cash on Delivery</h4>
                                <p style={{ fontSize: '13px', color: '#666' }}>
                                  Pay when you receive your order. Our delivery partner will collect payment at your doorstep.
                                </p>
                                <div style={{
                                  marginTop: '10px',
                                  padding: '10px',
                                  backgroundColor: '#d4edda',
                                  borderRadius: '8px',
                                  fontSize: '13px',
                                  color: '#155724'
                                }}>
                                  ✅ Available in: {COD_CITIES.join(', ')}
                                </div>
                                <div style={{
                                  marginTop: '8px',
                                  padding: '10px',
                                  backgroundColor: '#e3f2fd',
                                  borderRadius: '8px',
                                  fontSize: '13px',
                                  color: '#1565c0'
                                }}>
                                  💡 No transaction ID or screenshot needed.
                                </div>
                              </div>
                            ) : (
                              <div>
                                <h4 style={{ marginBottom: '10px' }}>
                                  {isKPay ? '🏦' : '📱'} Pay with {method.display_name}
                                </h4>
                                
                                {method.qr_code_url && (
                                  <div style={{ textAlign: 'center', marginBottom: '10px' }}>
                                    <img 
                                      src={method.qr_code_url} 
                                      alt={`${method.display_name} QR Code`}
                                      style={{
                                        maxWidth: '180px',
                                        border: '1px solid #ddd',
                                        borderRadius: '8px',
                                        padding: '10px',
                                        backgroundColor: 'white'
                                      }}
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                      }}
                                    />
                                    <p style={{ fontSize: '11px', color: '#888', marginTop: '4px' }}>
                                      Scan QR code with {method.display_name} app
                                    </p>
                                  </div>
                                )}
                                
                                <div style={{ 
                                  marginTop: '10px', 
                                  padding: '10px', 
                                  backgroundColor: 'white',
                                  borderRadius: '8px',
                                  fontSize: '13px'
                                }}>
                                  <div><strong>Account Name:</strong> {method.account_name}</div>
                                  <div><strong>Account Number:</strong> {method.account_number}</div>
                                  {method.phone_number && (
                                    <div><strong>Phone:</strong> {method.phone_number}</div>
                                  )}
                                  {method.instructions && (
                                    <div style={{ marginTop: '8px', color: '#888', fontSize: '12px' }}>
                                      📝 {method.instructions}
                                    </div>
                                  )}
                                </div>
                                <div style={{
                                  marginTop: '8px',
                                  padding: '10px',
                                  backgroundColor: '#fff3cd',
                                  borderRadius: '8px',
                                  fontSize: '13px',
                                  color: '#856404'
                                }}>
                                  ⚠️ Requires transaction ID or screenshot for verification.
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {selectedPaymentMethodId && selectedMethod && (
                <div style={{
                  marginTop: '15px',
                  padding: '10px',
                  backgroundColor: '#e8f5e9',
                  borderRadius: '8px',
                  fontSize: '13px',
                  border: '1px solid #c8e6c9'
                }}>
                  ✅ Selected: <strong>{selectedMethod.display_name}</strong>
                </div>
              )}
            </div>

            {/* PAYMENT VERIFICATION (Only for Digital Payments) */}
            {isDigitalPayment && selectedMethod && shippingInfo.city && (
              <div style={{
                backgroundColor: 'white',
                borderRadius: '15px',
                padding: '25px',
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
                marginBottom: '20px'
              }}>
                <h2 style={{ fontSize: '18px', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span>🔐</span> Payment Verification
                </h2>
                <p style={{ fontSize: '13px', color: '#666', marginBottom: '15px' }}>
                  Please provide your transaction details so we can verify your payment.
                </p>

                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
                    Transaction ID *
                  </label>
                  <input
                    type="text"
                    value={transactionId}
                    onChange={(e) => {
                      setTransactionId(e.target.value);
                      setVerificationError('');
                    }}
                    placeholder={`Enter your ${selectedMethod.display_name} transaction ID`}
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  />
                  <div style={{ fontSize: '12px', color: '#999', marginTop: '4px' }}>
                    You can find this in your {selectedMethod.display_name} app after making the transfer.
                  </div>
                </div>

                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
                    Upload Payment Screenshot <span style={{ fontSize: '12px', color: '#999' }}>(Optional but recommended)</span>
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
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.currentTarget.style.borderColor = '#cca38e';
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.currentTarget.style.borderColor = '#ddd';
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.currentTarget.style.borderColor = '#ddd';
                    const file = e.dataTransfer.files[0];
                    if (file) {
                      const event = { target: { files: [file] } } as any;
                      handleFileChange(event);
                    }
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/*"
                      style={{ display: 'none' }}
                    />
                    {screenshotPreview ? (
                      <div>
                        <img 
                          src={screenshotPreview} 
                          alt="Payment Screenshot" 
                          style={{
                            maxWidth: '200px',
                            maxHeight: '150px',
                            borderRadius: '8px',
                            marginBottom: '10px'
                          }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
                          <span style={{ color: '#2ecc71' }}>✅ Screenshot uploaded</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeScreenshot();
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
                        <div style={{ fontSize: '40px', marginBottom: '10px' }}>📷</div>
                        <p style={{ color: '#666' }}>Click or drag to upload payment screenshot</p>
                        <p style={{ fontSize: '12px', color: '#999' }}>JPEG, PNG, WEBP (Max 5MB)</p>
                      </div>
                    )}
                  </div>
                </div>

                {verificationError && (
                  <div style={{
                    padding: '10px',
                    backgroundColor: '#f8d7da',
                    color: '#721c24',
                    borderRadius: '8px',
                    fontSize: '13px',
                    marginBottom: '10px'
                  }}>
                    ⚠️ {verificationError}
                  </div>
                )}

                <div style={{
                  padding: '10px',
                  backgroundColor: '#e3f2fd',
                  borderRadius: '8px',
                  fontSize: '13px',
                  color: '#1565c0'
                }}>
                  💡 <strong>Note:</strong> We will verify your payment within 24 hours.
                  Please provide accurate transaction details.
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN - ORDER SUMMARY */}
          <div className="summary-sidebar">
            <div style={{
              backgroundColor: 'white',
              borderRadius: '15px',
              padding: '25px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
            }}>
              <h2 style={{ fontSize: '18px', marginBottom: '20px' }}>Order Summary</h2>

              <div style={{ maxHeight: '300px', overflowY: 'auto', marginBottom: '15px' }}>
                {cartItems.map((item) => (
                  <div
                    key={item.cart_item_id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '8px 0',
                      borderBottom: '1px solid #f5f5f5'
                    }}
                  >
                    <div style={{
                      width: '45px',
                      height: '45px',
                      backgroundColor: '#f8f8f8',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '20px'
                    }}>
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.product_name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }} />
                      ) : (
                        '💄'
                      )}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '13px', fontWeight: '500' }}>{item.product_name}</div>
                      <div style={{ fontSize: '12px', color: '#666' }}>Qty: {item.quantity}</div>
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: '600', color: '#cca38e' }}>
                      {formatPrice(item.price * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#666' }}>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#666' }}>Shipping</span>
                  <span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#666' }}>Tax (5%)</span>
                  <span>{formatPrice(tax)}</span>
                </div>
                {shipping > 0 && (
                  <div style={{ fontSize: '12px', color: '#666', marginBottom: '10px' }}>
                    🚚 Free shipping on orders over 150,000 MMK
                  </div>
                )}
                <div style={{
                  borderTop: '2px solid #f0f0f0',
                  paddingTop: '15px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '20px',
                  fontWeight: 'bold'
                }}>
                  <span>Total</span>
                  <span style={{ color: '#cca38e' }}>{formatPrice(total)}</span>
                </div>
              </div>

              <button
                onClick={placeOrder}
                disabled={submitting || !selectedPaymentMethodId || availableMethods.length === 0 || paymentMethodsLoading}
                style={{
                  width: '100%',
                  padding: '14px',
                  marginTop: '20px',
                  backgroundColor: (!selectedPaymentMethodId || submitting || availableMethods.length === 0 || paymentMethodsLoading) 
                    ? '#ccc' 
                    : '#cca38e',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '15px',
                  letterSpacing: '0.5px',
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                  cursor: (!selectedPaymentMethodId || submitting || availableMethods.length === 0 || paymentMethodsLoading) ? 'not-allowed' : 'pointer',
                  opacity: (!selectedPaymentMethodId || submitting || availableMethods.length === 0 || paymentMethodsLoading) ? 0.7 : 1,
                  boxShadow: '0 2px 6px rgba(204, 163, 142, 0.15)',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  if (!submitting && selectedPaymentMethodId && availableMethods.length > 0 && !paymentMethodsLoading) {
                    e.currentTarget.style.backgroundColor = '#bc937e';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!submitting && selectedPaymentMethodId && availableMethods.length > 0 && !paymentMethodsLoading) {
                    e.currentTarget.style.backgroundColor = '#cca38e';
                  }
                }}
                onMouseDown={(e) => {
                  if (!submitting && selectedPaymentMethodId && availableMethods.length > 0 && !paymentMethodsLoading) {
                    e.currentTarget.style.transform = 'scale(0.99)';
                  }
                }}
                onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                {submitting ? 'Placing Order...' : 'Proceed to Checkout'}
              </button>

              {!selectedPaymentMethodId && shippingInfo.city && (
                <p style={{ fontSize: '12px', color: '#f44336', textAlign: 'center', marginTop: '8px' }}>
                  Please select a payment method
                </p>
              )}

              {!shippingInfo.city && (
                <p style={{ fontSize: '12px', color: '#f44336', textAlign: 'center', marginTop: '8px' }}>
                  Please select your city first
                </p>
              )}

              <p style={{
                textAlign: 'center',
                fontSize: '12px',
                color: '#999',
                marginTop: '12px'
              }}>
                🔒 Your information is secure and encrypted
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ===== CUSTOM MODAL ===== */}
      {modal.isOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px',
          animation: 'fadeIn 0.2s ease'
        }}
        onClick={closeModal}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '20px 24px',
            maxWidth: '340px',
            width: '100%',
            boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
            animation: 'slideUp 0.2s ease'
          }}
          onClick={(e) => e.stopPropagation()}>
            {/* Icon */}
            <div style={{ textAlign: 'center', marginBottom: '10px' }}>
              {modal.type === 'success' && (
                <div style={{
                  width: '45px',
                  height: '45px',
                  borderRadius: '50%',
                  backgroundColor: '#d4edda',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto',
                  fontSize: '22px'
                }}>
                  ✅
                </div>
              )}
              {modal.type === 'error' && (
                <div style={{
                  width: '45px',
                  height: '45px',
                  borderRadius: '50%',
                  backgroundColor: '#f8d7da',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto',
                  fontSize: '22px'
                }}>
                  ❌
                </div>
              )}
              {modal.type === 'warning' && (
                <div style={{
                  width: '45px',
                  height: '45px',
                  borderRadius: '50%',
                  backgroundColor: '#fff3cd',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto',
                  fontSize: '22px'
                }}>
                  ⚠️
                </div>
              )}
              {modal.type === 'info' && (
                <div style={{
                  width: '45px',
                  height: '45px',
                  borderRadius: '50%',
                  backgroundColor: '#cce5ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto',
                  fontSize: '22px'
                }}>
                  ℹ️
                </div>
              )}
            </div>

            {/* Title */}
            <h3 style={{
              textAlign: 'center',
              fontSize: '16px',
              fontWeight: 'bold',
              color: '#333',
              marginBottom: '6px'
            }}>
              {modal.title}
            </h3>

            {/* Message */}
            <p style={{
              textAlign: 'center',
              fontSize: '13px',
              color: '#555',
              marginBottom: '16px',
              lineHeight: '1.5'
            }}>
              {modal.message}
            </p>

            {/* Buttons */}
            <div style={{
              display: 'flex',
              gap: '8px',
              justifyContent: 'center'
            }}>
              {modal.onConfirm ? (
                <>
                  <button
                    onClick={closeModal}
                    style={{
                      padding: '8px 18px',
                      borderRadius: '6px',
                      border: '1px solid #ddd',
                      backgroundColor: 'white',
                      color: '#666',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: '500'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirm}
                    style={{
                      padding: '8px 18px',
                      borderRadius: '6px',
                      border: 'none',
                      backgroundColor: modal.type === 'error' ? '#dc3545' : '#495057',
                      color: 'white',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: '500'
                    }}
                  >
                    Confirm
                  </button>
                </>
              ) : (
                <button
                  onClick={closeModal}
                  style={{
                    padding: '8px 24px',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: modal.type === 'error' ? '#dc3545' : '#495057',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: '500',
                    minWidth: '90px'
                  }}
                >
                  OK
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .checkout-grid {
          display: grid;
          grid-template-columns: 1fr 380px;
          gap: 30px;
        }
        .shipping-fields {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
        }
        .summary-sidebar {
          position: sticky;
          top: 20px;
          height: fit-content;
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from {
            transform: translateY(15px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        @media (max-width: 992px) {
          .checkout-grid {
            grid-template-columns: 1fr;
            gap: 20px;
          }
          .summary-sidebar {
            position: static;
          }
        }
        @media (max-width: 576px) {
          .shipping-fields {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </>
  );
}
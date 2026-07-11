// app/customer/cart/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiMinus, FiPlus, FiTrash2, FiShoppingBag, FiAlertCircle } from 'react-icons/fi';

interface CartItem {
  cart_item_id: number;
  variant_id: number;
  quantity: number;
  product_name: string;
  price: number | string;
  image_url: string;
  color?: string;
  size?: string;
  stock_quantity?: number; // ✅ Add stock quantity
}

export default function CartPage() {
  const router = useRouter();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [itemToRemove, setItemToRemove] = useState<number | null>(null);

  useEffect(() => {
    checkAuthAndFetchCart();
  }, []);

  const checkAuthAndFetchCart = async () => {
    const token = localStorage.getItem('customerToken');
    if (!token) {
      router.push('/customer/login');
      return;
    }
    await fetchCart();
  };

  const fetchCart = async () => {
    const token = localStorage.getItem('customerToken');
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/customer/cart', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!res.ok) {
        throw new Error('Failed to fetch cart');
      }
      
      const data = await res.json();
      
      const items = (data.items || []).map((item: any) => ({
        ...item,
        price: typeof item.price === 'string' ? parseFloat(item.price) : item.price,
        quantity: typeof item.quantity === 'string' ? parseInt(item.quantity) : item.quantity,
        cart_item_id: typeof item.cart_item_id === 'string' ? parseInt(item.cart_item_id) : item.cart_item_id,
        variant_id: typeof item.variant_id === 'string' ? parseInt(item.variant_id) : item.variant_id,
        stock_quantity: typeof item.stock_quantity === 'string' ? parseInt(item.stock_quantity) : item.stock_quantity || 0,
      }));
      
      setCartItems(items);
      setError(null);
    } catch (error) {
      console.error('Error fetching cart:', error);
      setError('Unable to load your cart. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getPrice = (price: number | string): number => {
    return typeof price === 'string' ? parseFloat(price) : price;
  };

  // ✅ Check if stock is available
  const isStockAvailable = (item: CartItem, newQuantity: number): boolean => {
    const stock = item.stock_quantity || 0;
    return newQuantity <= stock;
  };

  const updateQuantity = async (itemId: number, newQuantity: number) => {
    if (newQuantity < 1) {
      setItemToRemove(itemId);
      setShowRemoveModal(true);
      return;
    }

    // ✅ Check stock before updating
    const item = cartItems.find(i => i.cart_item_id === itemId);
    if (item && !isStockAvailable(item, newQuantity)) {
      setError(`Only ${item.stock_quantity} items available in stock.`);
      return;
    }
    
    setUpdating(true);
    setError(null);
    const token = localStorage.getItem('customerToken');
    
    // Optimistic update
    setCartItems(prevItems =>
      prevItems.map(item =>
        item.cart_item_id === itemId
          ? { ...item, quantity: newQuantity }
          : item
      )
    );
    
    try {
      const response = await fetch(`http://localhost:5000/api/customer/cart/item/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ quantity: newQuantity })
      });

      if (!response.ok) {
        let errorMessage = 'Failed to update quantity';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch (e) {
          errorMessage = response.statusText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      await fetchCart();
    } catch (error) {
      console.error('Error updating quantity:', error);
      setError(error instanceof Error ? error.message : 'Failed to update quantity');
      await fetchCart();
    } finally {
      setUpdating(false);
    }
  };

  const removeItem = async (itemId: number) => {
    setUpdating(true);
    setError(null);
    const token = localStorage.getItem('customerToken');
    
    setCartItems(prevItems =>
      prevItems.filter(item => item.cart_item_id !== itemId)
    );
    
    try {
      const response = await fetch(`http://localhost:5000/api/customer/cart/item/${itemId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        let errorMessage = 'Failed to remove item';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch (e) {
          errorMessage = response.statusText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      setShowRemoveModal(false);
      setItemToRemove(null);
      await fetchCart();
    } catch (error) {
      console.error('Error removing item:', error);
      setError(error instanceof Error ? error.message : 'Failed to remove item');
      await fetchCart();
    } finally {
      setUpdating(false);
    }
  };

  const handleRemoveClick = (itemId: number) => {
    setItemToRemove(itemId);
    setShowRemoveModal(true);
  };

  const confirmRemove = () => {
    if (itemToRemove !== null) {
      removeItem(itemToRemove);
    }
  };

  const cancelRemove = () => {
    setShowRemoveModal(false);
    setItemToRemove(null);
  };

  // ✅ Check if any item is out of stock
  const hasOutOfStockItems = cartItems.some(item => {
    const stock = item.stock_quantity || 0;
    return stock === 0;
  });

  // ✅ Check if any item has insufficient stock
  const hasInsufficientStock = cartItems.some(item => {
    const stock = item.stock_quantity || 0;
    return item.quantity > stock;
  });

  const subtotal = cartItems.reduce((sum, item) => {
    const price = getPrice(item.price);
    return sum + (price * item.quantity);
  }, 0);
  
  const shipping = subtotal > 50 ? 0 : 5.99;
  const tax = subtotal * 0.1;
  const total = subtotal + shipping + tax;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fdf6f0]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#b5836a]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#fdf6f0] px-6 text-center">
        <p className="text-red-600 font-bold mb-4">{error}</p>
        <button 
          onClick={fetchCart} 
          className="bg-[#cda38b] hover:bg-[#b5836a] text-white text-xs font-bold py-2.5 px-6 rounded-full transition duration-200 shadow-sm"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#fdf6f0] px-6 text-center pb-20">
        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-neutral-700 mb-4 shadow-sm border border-neutral-200">
          <FiShoppingBag size={24} />
        </div>
        <h2 className="text-xl font-serif font-bold text-neutral-900 mb-2">Your cart is empty</h2>
        <p className="text-sm text-neutral-600 max-w-xs mb-6 leading-relaxed">Looks like you haven't added any items to your cart yet.</p>
        <Link 
          href="/customer/products" 
          className="bg-[#cda38b] hover:bg-[#b5836a] text-white text-xs uppercase tracking-wider font-bold py-3 px-8 rounded-full transition duration-200 shadow-sm"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fdf6f0] text-neutral-800 font-sans antialiased flex flex-col">
      <div className="container mx-auto px-6 md:px-16 max-w-7xl pt-24 md:pt-28 pb-44 flex-grow">
        <h1 className="text-2xl md:text-3xl font-serif font-bold text-neutral-900 mb-8 tracking-tight">Shopping Cart</h1>
        
        {/* ✅ Stock warning messages */}
        {hasOutOfStockItems && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <FiAlertCircle className="text-red-500 mt-0.5 flex-shrink-0" size={20} />
            <div>
              <p className="text-red-700 font-semibold text-sm">One or more items are out of stock!</p>
              <p className="text-red-600 text-sm">Please remove these items to proceed with checkout.</p>
            </div>
          </div>
        )}

        {hasInsufficientStock && !hasOutOfStockItems && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <FiAlertCircle className="text-yellow-500 mt-0.5 flex-shrink-0" size={20} />
            <div>
              <p className="text-yellow-700 font-semibold text-sm">Some items have insufficient stock!</p>
              <p className="text-yellow-600 text-sm">Please reduce the quantity to match available stock.</p>
            </div>
          </div>
        )}
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          <div className="lg:col-span-2 space-y-4 mb-12">
            {cartItems.map((item) => {
              const price = getPrice(item.price);
              const itemTotal = price * item.quantity;
              const stock = item.stock_quantity || 0;
              const isOutOfStock = stock === 0;
              const isLowStock = stock > 0 && stock <= 5;
              const isExceedingStock = item.quantity > stock;
              
              return (
                <div 
                  key={item.cart_item_id} 
                  className={`bg-white rounded-xl border p-4 md:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs transition-all duration-200 ${isOutOfStock ? 'border-red-300 bg-red-50/30' : 'border-neutral-300'}`}
                >
                  <div className="flex items-center gap-4 flex-1">
                    <Link href={`/customer/products/${item.variant_id}`} className="shrink-0">
                      <div className="w-20 h-20 bg-[#faf5f0] rounded-lg flex items-center justify-center p-2 overflow-hidden border border-neutral-200">
                        {item.image_url ? (
                          <img 
                            src={item.image_url} 
                            alt={item.product_name} 
                            className="max-h-full max-w-full object-contain mix-blend-multiply" 
                          />
                        ) : (
                          <span className="text-xl">💄</span>
                        )}
                      </div>
                    </Link>
                    
                    <div className="space-y-1 flex-1">
                      <Link href={`/customer/products/${item.variant_id}`} className="text-neutral-900 hover:text-[#b5836a] transition-colors">
                        <h3 className="text-base font-semibold line-clamp-1 leading-tight">{item.product_name}</h3>
                      </Link>
                      
                      {(item.color || item.size) && (
                        <p className="text-xs font-bold text-neutral-600 tracking-wide uppercase">
                          {item.color && `Color: ${item.color}`}
                          {item.color && item.size && ' • '}
                          {item.size && `Size: ${item.size}`}
                        </p>
                      )}
                      
                      <p className="text-sm font-bold text-[#b5836a]">${price.toFixed(2)}</p>
                      
                      {/* ✅ Stock indicator */}
                      <div className="flex items-center gap-2 mt-1">
                        {isOutOfStock ? (
                          <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                            Out of Stock
                          </span>
                        ) : isLowStock ? (
                          <span className="text-xs font-bold text-yellow-600 bg-yellow-100 px-2 py-0.5 rounded-full">
                            Only {stock} left!
                          </span>
                        ) : (
                          <span className="text-xs text-green-600 font-medium">
                            ✓ In Stock
                          </span>
                        )}
                        
                        {isExceedingStock && (
                          <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                            Exceeds Stock
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-neutral-200">
                    <div className="flex flex-col items-start sm:items-end gap-2">
                      <div className="flex items-center bg-neutral-100 rounded-lg border border-neutral-300 p-1">
                        <button
                          onClick={() => updateQuantity(item.cart_item_id, item.quantity - 1)}
                          disabled={updating || isOutOfStock}
                          className="w-7 h-7 flex items-center justify-center text-neutral-800 hover:bg-white rounded-md transition disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <FiMinus size={12} className="stroke-[2.5]" />
                        </button>
                        <span className={`w-9 text-center text-xs font-bold ${isOutOfStock ? 'text-red-500' : 'text-neutral-900'}`}>
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.cart_item_id, item.quantity + 1)}
                          disabled={updating || isOutOfStock || item.quantity >= stock}
                          className="w-7 h-7 flex items-center justify-center text-neutral-800 hover:bg-white rounded-md transition disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <FiPlus size={12} className="stroke-[2.5]" />
                        </button>
                      </div>
                      
                      {/* ✅ Show max stock info */}
                      {!isOutOfStock && (
                        <span className="text-[10px] text-neutral-500">
                          Max: {stock}
                        </span>
                      )}
                      
                      <button
                        onClick={() => handleRemoveClick(item.cart_item_id)}
                        disabled={updating}
                        className="text-xs font-medium text-neutral-600 hover:text-red-600 transition flex items-center gap-1 disabled:opacity-50 px-1"
                      >
                        <FiTrash2 size={12} /> Remove
                      </button>
                    </div>
                    
                    <div className="text-right min-w-[70px]">
                      <p className="text-base font-bold text-neutral-900">${itemTotal.toFixed(2)}</p>
                      {isExceedingStock && (
                        <p className="text-[10px] text-red-600 font-medium">
                          Stock: {stock}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            
            <div className="pt-6">
              <Link href="/customer/products" className="text-xs text-[#b5836a] font-bold tracking-wider uppercase hover:underline">
                &larr; Continue Shopping
              </Link>
            </div>
          </div>
          
          <div className="lg:sticky lg:top-28 mb-12">
            <div className="bg-white rounded-xl border border-neutral-300 p-6 shadow-xs space-y-6">
              <h2 className="text-base font-serif font-bold text-neutral-900 border-b border-neutral-200 pb-3">Order Summary</h2>
              
              <div className="space-y-3 text-sm text-neutral-700 font-medium">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-bold text-neutral-900">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>
                    {shipping === 0 ? <span className="text-emerald-700 font-bold">Free</span> : <span className="text-neutral-900 font-bold">${shipping.toFixed(2)}</span>}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Tax</span>
                  <span className="font-bold text-neutral-900">${tax.toFixed(2)}</span>
                </div>
                {shipping > 0 && (
                  <div className="bg-amber-100/70 border border-amber-300 text-amber-900 p-2.5 rounded-lg text-xs font-semibold leading-normal">
                    🚚 Free standard delivery on orders over $50
                  </div>
                )}
              </div>
              
              <div className="border-t border-neutral-200 pt-4 flex justify-between items-baseline">
                <span className="text-sm font-bold text-neutral-900">Total Amount</span>
                <span className="text-xl font-bold text-neutral-900">${total.toFixed(2)}</span>
              </div>
              
              <button
                onClick={() => router.push('/customer/checkout')}
                disabled={updating || cartItems.length === 0 || hasOutOfStockItems || hasInsufficientStock}
                className={`w-full text-white text-xs uppercase tracking-wider font-bold py-3.5 px-4 rounded-xl transition duration-200 shadow-sm ${
                  updating || cartItems.length === 0 || hasOutOfStockItems || hasInsufficientStock
                    ? 'bg-neutral-300 cursor-not-allowed'
                    : 'bg-[#cda38b] hover:bg-[#b5836a]'
                }`}
              >
                {hasOutOfStockItems ? 'Remove Out of Stock Items' :
                 hasInsufficientStock ? 'Adjust Quantities' :
                 'Proceed to Checkout'}
              </button>
              
              {(hasOutOfStockItems || hasInsufficientStock) && (
                <p className="text-xs text-red-600 text-center font-medium">
                  Please fix stock issues before checkout
                </p>
              )}
              
              <div className="text-center space-y-2 pt-2 border-t border-neutral-100">
                <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider">Guaranteed Secure Checkout</p>
                <div className="flex justify-center gap-3 text-neutral-700 font-semibold text-xs">
                  <span>💳 Credit Card</span>
                  <span>📱 Digital Pay</span>
                  <span>💵 Cash</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {showRemoveModal && (
        <div 
          className="fixed inset-0 bg-neutral-900/50 backdrop-blur-xs flex items-center justify-center z-[9999] px-4 animate-fade-in"
          onClick={cancelRemove}
        >
          <div 
            className="bg-white rounded-2xl p-6 max-w-sm w-full text-center shadow-xl border border-neutral-200 transform scale-100 transition-all"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-10 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <FiTrash2 size={16} />
            </div>
            <h3 className="text-base font-serif font-bold text-neutral-900 mb-2">Remove Item?</h3>
            <p className="text-xs text-neutral-700 font-medium max-w-xs mx-auto mb-5 leading-relaxed">
              Are you sure you want to remove this item from your shopping bag?
            </p>
            
            <div className="flex gap-3 justify-center">
              <button 
                onClick={cancelRemove} 
                className="flex-1 py-2 px-4 rounded-full border border-neutral-300 text-neutral-800 hover:bg-neutral-50 text-xs font-bold transition"
              >
                Cancel
              </button>
              <button 
                onClick={confirmRemove} 
                className="flex-1 py-2 px-4 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-xs"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
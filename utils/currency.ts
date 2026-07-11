// utils/currency.ts

export const CURRENCY = {
  code: 'MMK',
  symbol: 'K',
  locale: 'my-MM',
};

// ✅ MMK ပုံမှန် format (ဥပမာ - 150,000 K)
export const formatPrice = (amount: number): string => {
  if (isNaN(amount) || amount === undefined || amount === null) return '0 K';
  
  const formatted = new Intl.NumberFormat(CURRENCY.locale, {
    style: 'currency',
    currency: CURRENCY.code,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  
  return formatted;
};

// ✅ အတိုကောက် format (ဥပမာ - 150K, 1.5M)
export const formatPriceShort = (amount: number): string => {
  if (isNaN(amount) || amount === undefined || amount === null) return '0K';
  
  if (amount >= 10000000) {
    return (amount / 10000000).toFixed(1) + 'Cr K';
  }
  if (amount >= 1000000) {
    return (amount / 1000000).toFixed(1) + 'M K';
  }
  if (amount >= 100000) {
    return (amount / 1000).toFixed(0) + 'K K';
  }
  if (amount >= 1000) {
    return (amount / 1000).toFixed(0) + 'K K';
  }
  
  return formatPrice(amount);
};

// ✅ Compact format (ဥပမာ - 150K, 1.5M, 15Cr)
export const formatPriceCompact = (amount: number): string => {
  if (isNaN(amount) || amount === undefined || amount === null) return '0K';
  
  const formatter = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    compactDisplay: 'short',
  });
  
  return formatter.format(amount) + ' K';
};

// ✅ ရိုးရိုး number format (comma separated) 
export const formatNumber = (amount: number): string => {
  if (isNaN(amount) || amount === undefined || amount === null) return '0';
  
  return new Intl.NumberFormat(CURRENCY.locale).format(amount);
};

// ✅ သင့်တော်တဲ့ format ကို auto ရွေး (သေးရင် full, ကြီးရင် short)
export const formatPriceAuto = (amount: number): string => {
  if (isNaN(amount) || amount === undefined || amount === null) return '0 K';
  
  // 100,000 အောက်ဆိုရင် full format
  if (amount < 100000) {
    return formatPrice(amount);
  }
  
  // 100,000 နဲ့အထက်ဆိုရင် short format
  return formatPriceShort(amount);
};

// ✅ Total Calculation
export const calculateTotal = (items: Array<{ price: number; quantity: number }>) => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = subtotal > 150000 ? 0 : 5000;
  const tax = subtotal * 0.05;
  return {
    subtotal,
    shipping,
    tax,
    total: subtotal + shipping + tax,
  };
};

// ✅ MMK formatted total with breakdown
export const calculateTotalFormatted = (items: Array<{ price: number; quantity: number }>) => {
  const totals = calculateTotal(items);
  return {
    subtotal: formatPrice(totals.subtotal),
    shipping: formatPrice(totals.shipping),
    tax: formatPrice(totals.tax),
    total: formatPrice(totals.total),
    raw: totals
  };
};
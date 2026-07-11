// components/ui/Button.tsx

import React, { ReactNode } from 'react';

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning' | 'outline' | 'gradient';
  size?: 'sm' | 'md' | 'lg';
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  fullWidth?: boolean;
}

const variantStyles = {
  primary: {
    background: 'linear-gradient(135deg, #ff6b8b 0%, #ff8fab 100%)',
    color: 'white'
  },
  secondary: {
    background: '#f0f0f0',
    color: '#666'
  },
  danger: {
    background: '#dc3545',
    color: 'white'
  },
  success: {
    background: '#28a745',
    color: 'white'
  },
  warning: {
    background: '#ffc107',
    color: '#333'
  },
  outline: {
    background: 'transparent',
    color: '#ff6b8b',
    border: '2px solid #ff6b8b'
  },
  gradient: {
    background: 'linear-gradient(135deg, #ff6b8b 0%, #9b59b6 100%)',
    color: 'white'
  }
};

const sizeStyles = {
  sm: { padding: '6px 14px', fontSize: '12px' },
  md: { padding: '10px 24px', fontSize: '14px' },
  lg: { padding: '14px 32px', fontSize: '16px' }
};

export default function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  className = '',
  style = {},
  fullWidth = false
}: ButtonProps) {
  const variantStyle = variantStyles[variant];
  const sizeStyle = sizeStyles[size];

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        ...variantStyle,
        ...sizeStyle,
        border: variant === 'outline' ? '2px solid #ff6b8b' : 'none',
        borderRadius: '10px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontWeight: '500',
        opacity: disabled ? 0.6 : 1,
        transition: 'all 0.3s',
        width: fullWidth ? '100%' : 'auto',
        ...style
      }}
      className={className}
    >
      {children}
    </button>
  );
}
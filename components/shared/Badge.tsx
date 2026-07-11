// components/shared/Badge.tsx

'use client';

import { ReactNode } from 'react';

interface BadgeProps {
  children: ReactNode;
  variant?: 'default' | 'primary' | 'purple' | 'danger' | 'warning' | 'success' | 'gradient';
  size?: 'xs' | 'sm' | 'md';
  className?: string;
  rounded?: 'full' | 'md' | 'lg';
}

const variantClasses = {
  default: 'bg-slate-100 text-slate-700',
  primary: 'bg-pink-100 text-pink-700',
  purple: 'bg-purple-100 text-purple-700',
  danger: 'bg-red-100 text-red-700',
  warning: 'bg-amber-100 text-amber-700',
  success: 'bg-green-100 text-green-700',
  gradient: 'bg-gradient-to-r from-pink-500 to-purple-500 text-white',
};

const sizeClasses = {
  xs: 'text-[8px] px-1.5 py-0.5',
  sm: 'text-[10px] px-2 py-0.5',
  md: 'text-xs px-2.5 py-1',
};

const roundedClasses = {
  full: 'rounded-full',
  md: 'rounded-md',
  lg: 'rounded-lg',
};

export default function Badge({
  children,
  variant = 'default',
  size = 'sm',
  className = '',
  rounded = 'full',
}: BadgeProps) {
  return (
    <span className={`
      inline-flex items-center font-bold
      ${variantClasses[variant]}
      ${sizeClasses[size]}
      ${roundedClasses[rounded]}
      ${className}
    `}>
      {children}
    </span>
  );
}
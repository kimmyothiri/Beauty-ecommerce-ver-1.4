import React, { ChangeEvent } from 'react';

interface InputProps {
  label?: string;
  name?: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'textarea' | 'date' | 'file';
  value: string | number;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  rows?: number;
  className?: string;
  style?: React.CSSProperties;
  accept?: string;
  multiple?: boolean;
  min?: string | number;
  step?: string | number;
  error?: string;
}

export default function Input({
  label,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  rows = 3,
  className = '',
  style = {},
  accept,
  multiple,
  min,
  step,
  error
}: InputProps) {
  const baseStyle = {
    width: '100%',
    padding: '10px',
    border: error ? '2px solid #dc3545' : '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '14px',
    transition: 'border-color 0.3s',
    ...style
  };

  const inputProps = {
    name,
    value,
    onChange,
    placeholder,
    required,
    disabled,
    style: baseStyle,
    className,
    ...(accept && { accept }),
    ...(multiple && { multiple }),
    ...(min !== undefined && { min }),
    ...(step && { step })
  };

  return (
    <div style={{ marginBottom: '15px' }}>
      {label && (
        <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
          {label}
          {required && <span style={{ color: '#e74c3c' }}> *</span>}
        </label>
      )}
      {type === 'textarea' ? (
        <textarea rows={rows} {...inputProps as any} />
      ) : type === 'file' ? (
        <input type="file" {...inputProps as any} />
      ) : (
        <input type={type} {...inputProps as any} />
      )}
      {error && <p style={{ color: '#dc3545', fontSize: '12px', marginTop: '4px' }}>{error}</p>}
    </div>
  );
}
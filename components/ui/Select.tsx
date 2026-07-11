import React from 'react';

interface SelectProps {
  label?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: React.ReactNode;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  style?: React.CSSProperties;
}

export default function Select({
  label,
  value,
  onChange,
  children,
  placeholder = 'Select...',
  required = false,
  disabled = false,
  style = {}
}: SelectProps) {
  return (
    <div style={{ marginBottom: '15px' }}>
      {label && (
        <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', fontSize: '14px' }}>
          {label}
          {required && <span style={{ color: '#e74c3c' }}> *</span>}
        </label>
      )}
      <select
        value={value}
        onChange={onChange}
        disabled={disabled}
        style={{
          width: '100%',
          padding: '10px',
          border: '1px solid #ddd',
          borderRadius: '8px',
          fontSize: '14px',
          background: 'white',
          ...style
        }}
      >
        <option value="">{placeholder}</option>
        {children}
      </select>
    </div>
  );
}
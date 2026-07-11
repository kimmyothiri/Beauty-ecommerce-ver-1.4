import React from 'react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onClear?: () => void;
  filters?: React.ReactNode;
  // ✅ Items Per Page Props
  showPerPage?: boolean;
  itemsPerPage?: number;
  onItemsPerPageChange?: (value: number) => void;
  perPageOptions?: number[];
}

export default function SearchBar({ 
  value, 
  onChange, 
  placeholder = 'Search...', 
  onClear,
  filters ,
  // ✅ Items Per Page
  showPerPage = false,
  itemsPerPage = 10,
  onItemsPerPageChange,
  perPageOptions = [10, 25, 50, 100]
}: SearchBarProps) {
  return (
    <div style={{
      display: 'flex',
      gap: '15px',
      flexWrap: 'wrap',
      backgroundColor: 'white',
      padding: '15px 20px',
      borderRadius: '12px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
      marginBottom: '25px',
      alignItems: 'center',
      justifyContent: 'space-between'
    }}>
      {/* Search Input */}
      <div style={{
        display: 'flex',
        gap: '15px',
        flex: 1,
        minWidth: '200px'
      }}>
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{
            flex: 1,
            padding: '10px 15px',
            border: '1px solid #ddd',
            borderRadius: '8px',
            fontSize: '14px',
            outline: 'none',
            transition: 'border-color 0.2s'
          }}
          onFocus={(e) => e.currentTarget.style.borderColor = '#0f7a87'}
          onBlur={(e) => e.currentTarget.style.borderColor = '#ddd'}
        />
        {onClear && value && (
          <button
            onClick={onClear}
            style={{
              padding: '10px 20px',
              background: '#f0f0f0',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              color: '#666',
              transition: 'background 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = '#e0e0e0'}
            onMouseLeave={(e) => e.currentTarget.style.background = '#f0f0f0'}
          >
            ✕ Clear
          </button>
        )}
      </div>
         {filters && (
        <div style={{ flexShrink: 0 }}>
          {filters}
        </div>
      )}

      {/* ✅ Items Per Page Selector */}
      {showPerPage && onItemsPerPageChange && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          flexShrink: 0
        }}>
          <label style={{
            fontSize: '13px',
            color: '#666',
            whiteSpace: 'nowrap'
          }}>
            Show:
          </label>
          <select
            value={itemsPerPage}
            onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #ddd',
              fontSize: '13px',
              background: 'white',
              cursor: 'pointer',
              outline: 'none',
              transition: 'border-color 0.2s'
            }}
            onFocus={(e) => e.currentTarget.style.borderColor = '#0f7a87'}
            onBlur={(e) => e.currentTarget.style.borderColor = '#ddd'}
          >
            {perPageOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
'use client';

import React from 'react';

interface TableControlsProps {
  // Search
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  onSearchClear?: () => void;
  
  // Total Items
  totalItems?: number;
  currentPage?: number;
  itemsPerPage?: number;
  
  // Extra Actions
  extraActions?: React.ReactNode;
}

export default function TableControls({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  onSearchClear,
  
  totalItems,
  currentPage,
  itemsPerPage = 10,
  
  extraActions
}: TableControlsProps) {
  
  const startItem = currentPage && itemsPerPage && totalItems
    ? (currentPage - 1) * itemsPerPage + 1
    : 0;
  const endItem = currentPage && itemsPerPage && totalItems
    ? Math.min(currentPage * itemsPerPage, totalItems)
    : 0;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
      marginBottom: '20px'
    }}>
      {/* Row 1: Search + Extra Actions */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '12px',
        backgroundColor: 'white',
        padding: '12px 16px',
        borderRadius: '12px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
      }}>
        {/* Search Input */}
        <div style={{
          display: 'flex',
          flex: 1,
          minWidth: '200px',
          gap: '8px',
          alignItems: 'center'
        }}>
          <span style={{ fontSize: '16px', color: '#999' }}>🔍</span>
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{
              flex: 1,
              padding: '8px 12px',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '14px',
              outline: 'none',
              transition: 'border-color 0.2s',
              background: '#f8fafc'
            }}
            onFocus={(e) => e.currentTarget.style.borderColor = '#0f7a87'}
            onBlur={(e) => e.currentTarget.style.borderColor = '#e2e8f0'}
          />
          {onSearchClear && searchValue && (
            <button
              onClick={onSearchClear}
              style={{
                padding: '6px 12px',
                background: '#f1f3f5',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                color: '#666',
                fontSize: '13px',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#e9ecef'}
              onMouseLeave={(e) => e.currentTarget.style.background = '#f1f3f5'}
            >
              Clear
            </button>
          )}
        </div>

        {/* Extra Actions (Filter, Export, etc.) */}
        {extraActions && (
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px' }}>
            {extraActions}
          </div>
        )}
      </div>

      {/* Row 2: Total Items Info */}
      {totalItems !== undefined && totalItems > 0 && currentPage !== undefined && (
        <div style={{
          fontSize: '13px',
          color: '#6b878a',
          padding: '0 4px'
        }}>
          Showing {startItem} - {endItem} of {totalItems} items
        </div>
      )}
    </div>
  );
}
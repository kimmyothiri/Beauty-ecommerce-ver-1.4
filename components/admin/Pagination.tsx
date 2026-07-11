'use client';

import React from 'react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  itemsPerPage?: number;
  siblingCount?: number;
}

export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage,
  siblingCount = 1
}: PaginationProps) {
  // ဘယ်နှစ်မျက်နှာ ပြရမလဲ တွက်တယ်
  const getVisiblePages = () => {
    const totalPageNumbers = siblingCount * 2 + 5; // 1 + 2*siblingCount + first + last + current
    const pages: (number | string)[] = [];

    if (totalPages <= totalPageNumbers) {
      // စုစုပေါင်း page နည်းရင် အကုန်ပြမယ်
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // များရင် အဓိကတွေပဲပြမယ်
      const leftSibling = Math.max(currentPage - siblingCount, 1);
      const rightSibling = Math.min(currentPage + siblingCount, totalPages);

      const shouldShowLeftDots = leftSibling > 2;
      const shouldShowRightDots = rightSibling < totalPages - 1;

      // First page
      pages.push(1);

      // Left dots
      if (shouldShowLeftDots) {
        pages.push('...');
      }

      // Middle pages
      for (let i = leftSibling; i <= rightSibling; i++) {
        if (i > 1 && i < totalPages) {
          pages.push(i);
        }
      }

      // Right dots
      if (shouldShowRightDots) {
        pages.push('...');
      }

      // Last page
      if (totalPages > 1) {
        pages.push(totalPages);
      }
    }

    return pages;
  };

  const visiblePages = getVisiblePages();
  const startItem = (currentPage - 1) * (itemsPerPage || 0) + 1;
  const endItem = Math.min(currentPage * (itemsPerPage || 0), totalItems || 0);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '12px',
      marginTop: '24px',
      padding: '16px 0'
    }}>
      {/* Items Info */}
      {totalItems !== undefined && itemsPerPage !== undefined && (
        <div style={{
          fontSize: '13px',
          color: '#6b878a'
        }}>
          Showing {startItem} - {endItem} of {totalItems} items
        </div>
      )}

      {/* Pagination Buttons */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        flexWrap: 'wrap',
        justifyContent: 'center'
      }}>
        {/* Previous Button */}
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          style={{
            padding: '8px 14px',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            background: currentPage === 1 ? '#f1f3f5' : 'white',
            color: currentPage === 1 ? '#adb5bd' : '#2d3748',
            cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
            fontSize: '13px',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}
          onMouseEnter={(e) => {
            if (currentPage !== 1) {
              e.currentTarget.style.background = '#edf2f7';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'white';
          }}
        >
          <span>‹</span> Previous
        </button>

        {/* Page Numbers */}
        {visiblePages.map((page, index) => {
          if (page === '...') {
            return (
              <span
                key={`dots-${index}`}
                style={{
                  padding: '8px 4px',
                  color: '#adb5bd',
                  fontSize: '14px'
                }}
              >
                …
              </span>
            );
          }

          const pageNumber = page as number;
          const isActive = pageNumber === currentPage;

          return (
            <button
              key={pageNumber}
              onClick={() => onPageChange(pageNumber)}
              style={{
                minWidth: '38px',
                height: '38px',
                padding: '0 8px',
                borderRadius: '8px',
                border: isActive ? '1px solid #0f7a87' : '1px solid transparent',
                background: isActive ? '#0f7a87' : 'white',
                color: isActive ? 'white' : '#2d3748',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: isActive ? '600' : '400',
                transition: 'all 0.2s',
                boxShadow: isActive ? '0 4px 12px rgba(15, 122, 135, 0.25)' : 'none'
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = '#edf2f7';
                  e.currentTarget.style.borderColor = '#e2e8f0';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'white';
                  e.currentTarget.style.borderColor = 'transparent';
                }
              }}
            >
              {pageNumber}
            </button>
          );
        })}

        {/* Next Button */}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          style={{
            padding: '8px 14px',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            background: currentPage === totalPages ? '#f1f3f5' : 'white',
            color: currentPage === totalPages ? '#adb5bd' : '#2d3748',
            cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
            fontSize: '13px',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}
          onMouseEnter={(e) => {
            if (currentPage !== totalPages) {
              e.currentTarget.style.background = '#edf2f7';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'white';
          }}
        >
          Next <span>›</span>
        </button>
      </div>
    </div>
  );
}
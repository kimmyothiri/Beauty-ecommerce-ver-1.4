import React, { ReactNode } from 'react';

interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (item: T, index: number) => ReactNode;
  width?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (item: T) => void;
  emptyMessage?: string;
  rowStyle?: (item: T) => React.CSSProperties;
  rowClassName?: (item: T) => string;
}

export default function DataTable<T extends { [key: string]: any }>({
  data,
  columns,
  onRowClick,
  emptyMessage = 'No data found',
  rowStyle,
  rowClassName
}: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <div style={{
      backgroundColor: 'white',
      borderRadius: '12px',
      overflow: 'hidden',
      boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
    }}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #f0f0f0' }}>
              {columns.map((col) => (
                <th 
                  key={String(col.key)} 
                  style={{ 
                    padding: '12px 15px', 
                    textAlign: 'left', 
                    fontSize: '12px', 
                    color: '#666',
                    width: col.width || 'auto'
                  }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((item, index) => (
              <tr
                key={index}
                onClick={() => onRowClick?.(item)}
                style={{
                  borderBottom: '1px solid #f0f0f0',
                  cursor: onRowClick ? 'pointer' : 'default',
                  transition: 'background 0.2s',
                  ...(rowStyle ? rowStyle(item) : {})
                }}
                className={rowClassName ? rowClassName(item) : ''}
                onMouseEnter={(e) => {
                  if (!rowClassName) {
                    e.currentTarget.style.background = '#f8f9fa';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!rowClassName) {
                    e.currentTarget.style.background = 'white';
                  }
                }}
              >
                {columns.map((col) => (
                  <td key={String(col.key)} style={{ padding: '12px 15px' }}>
                    {col.render ? col.render(item, index) : item[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
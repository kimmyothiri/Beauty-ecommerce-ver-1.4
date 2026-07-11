import React from 'react';

interface ActionButtonsProps {
  onEdit?: () => void;
  onDelete?: () => void;
  onView?: () => void;
  onApprove?: () => void;
  onReject?: () => void;
  onAddStock?: () => void;
  onViewImages?: () => void;
  customActions?: { label: string; onClick: () => void; color?: string; icon?: string }[];
  loading?: boolean;
}

export default function ActionButtons({ 
  onEdit, 
  onDelete, 
  onView, 
  onApprove, 
  onReject,
  onAddStock,
  onViewImages,
  customActions = [],
  loading = false
}: ActionButtonsProps) {
  const buttonStyle = (bg: string, color: string = 'white') => ({
    padding: '4px 10px',
    background: bg,
    color: color,
    border: 'none',
    borderRadius: '4px',
    cursor: loading ? 'not-allowed' : 'pointer',
    fontSize: '11px',
    opacity: loading ? 0.6 : 1,
    transition: 'opacity 0.2s'
  });

  return (
    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
      {onView && (
        <button onClick={onView} style={buttonStyle('#3498db')} disabled={loading}>
          📋 View
        </button>
      )}
      {onEdit && (
        <button onClick={onEdit} style={buttonStyle('#ffc107', '#333')} disabled={loading}>
          ✏️ Edit
        </button>
      )}
      {onViewImages && (
        <button onClick={onViewImages} style={buttonStyle('#9b59b6')} disabled={loading}>
          🖼️ Images
        </button>
      )}
      {onAddStock && (
        <button onClick={onAddStock} style={buttonStyle('#2ecc71')} disabled={loading}>
          ➕ Add Stock
        </button>
      )}
      {onApprove && (
        <button onClick={onApprove} style={buttonStyle('#28a745')} disabled={loading}>
          ✅ Approve
        </button>
      )}
      {onReject && (
        <button onClick={onReject} style={buttonStyle('#dc3545')} disabled={loading}>
          ❌ Reject
        </button>
      )}
      {onDelete && (
        <button onClick={onDelete} style={buttonStyle('#dc3545')} disabled={loading}>
          🗑️ Delete
        </button>
      )}
      {customActions.map((action, idx) => (
        <button
          key={idx}
          onClick={action.onClick}
          style={buttonStyle(action.color || '#6c757d')}
          disabled={loading}
        >
          {action.icon || '📌'} {action.label}
        </button>
      ))}
    </div>
  );
}
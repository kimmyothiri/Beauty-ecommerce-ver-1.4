// src/components/admin/AdminHeader.tsx
'use client';

import { useState } from 'react';
import AdminNotification from './AdminNotification';

interface AdminHeaderProps {
  userName: string;
}

export default function AdminHeader({ userName }: AdminHeaderProps) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  return (
    <header style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '16px 24px',
      background: 'rgba(255, 255, 255, 0.6)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderRadius: '20px',
      marginBottom: '30px',
      border: '1px solid rgba(255, 255, 255, 0.6)',
      boxShadow: '0 4px 20px rgba(0,0,0,0.03)'
    }}>
      <div>
        <h1 style={{
          fontSize: '20px',
          fontWeight: '600',
          color: '#1a3336',
          margin: 0,
          letterSpacing: '-0.3px'
        }}>
          👋 Welcome back, <span style={{ color: '#0f7a87' }}>{userName}</span>
        </h1>
        <p style={{
          fontSize: '13px',
          color: '#6b878a',
          margin: '4px 0 0 0'
        }}>
          Here's what's happening with your store today
        </p>
      </div>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '16px'
      }}>
        {/* ✅ Notification Bell */}
        <AdminNotification />

        {/* Profile */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #0f7a87 0%, #1794a3 100%)',
              color: 'white',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
              fontWeight: '600',
              boxShadow: '0 4px 12px rgba(15, 122, 135, 0.2)',
              transition: 'transform 0.2s, box-shadow 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.05)';
              e.currentTarget.style.boxShadow = '0 6px 20px rgba(15, 122, 135, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(15, 122, 135, 0.2)';
            }}
          >
            {userName.charAt(0).toUpperCase()}
          </button>

          {isProfileOpen && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: 0,
              background: 'white',
              borderRadius: '12px',
              boxShadow: '0 8px 30px rgba(0,0,0,0.1)',
              padding: '8px 0',
              minWidth: '180px',
              border: '1px solid #f0f0f0',
              zIndex: 100
            }}>
              <div style={{
                padding: '12px 16px',
                borderBottom: '1px solid #f0f0f0'
              }}>
                <div style={{ fontWeight: '600', fontSize: '14px', color: '#1a3336' }}>
                  {userName}
                </div>
                <div style={{ fontSize: '12px', color: '#999' }}>
                  Administrator
                </div>
              </div>
              <button
                onClick={() => {
                  localStorage.removeItem('adminToken');
                  localStorage.removeItem('adminData');
                  window.location.href = '/admin/login';
                }}
                style={{
                  width: '100%',
                  padding: '10px 16px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: '14px',
                  color: '#e74c3c',
                  transition: 'background 0.2s',
                  borderRadius: '0 0 12px 12px'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#fef2f2'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                🚪 Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
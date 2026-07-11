'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
// ✅ AdminHeader ကို import လုပ်ပါ
import AdminHeader from '@/components/admin/AdminHeader';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  ShoppingCart, 
  Users, 
  BarChart3, 
  LogOut, 
  Bell, 
  ChevronLeft, 
  ChevronRight 
} from 'lucide-react';

interface MenuItem {
  path: string;
  label: string;
  icon: React.ReactNode;
}

const menuItems: MenuItem[] = [
  { path: '/admin', label: 'Dashboard', icon: <LayoutDashboard size={18} strokeWidth={2} /> },
  { path: '/admin/products', label: 'Products', icon: <ShoppingBag size={18} strokeWidth={2} /> },
  { path: '/admin/orders', label: 'Orders', icon: <ShoppingCart size={18} strokeWidth={2} /> },
  { path: '/admin/customers', label: 'Customers', icon: <Users size={18} strokeWidth={2} /> },
  { path: '/admin/inventory', label: 'Inventory', icon: <BarChart3 size={18} strokeWidth={2} /> },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [admin, setAdmin] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    const adminData = localStorage.getItem('adminData');
    
    if (!token) {
      router.push('/admin/login');
      return;
    }
    
    if (adminData) {
      setAdmin(JSON.parse(adminData));
    }
    setIsLoading(false);
  }, [pathname]);

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminData');
    router.push('/admin/login');
  };

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'sans-serif', color: '#608085' }}>
        Loading Layout...
      </div>
    );
  }

  return (
    <div style={{ 
      display: 'flex', 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #d2e7e6 0%, #e1edf0 40%, #e7e5f3 100%)', 
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif',
      color: '#2d3a3a'
    }}>
      {/* ============================================================
          SIDEBAR
          ============================================================ */}
      <aside style={{
        width: isSidebarOpen ? '260px' : '80px',
        background: 'rgba(255, 255, 255, 0.45)', 
        backdropFilter: 'blur(30px)',
        WebkitBackdropFilter: 'blur(30px)',
        borderRight: '1px solid rgba(255, 255, 255, 0.5)',
        padding: '30px 0',
        transition: 'width 0.4s cubic-bezier(0.25, 1, 0.5, 1)',
        position: 'fixed',
        top: 0,
        left: 0,
        bottom: 0,
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '10px 0 40px rgba(96, 128, 133, 0.08)'
      }}>
        {/* Brand Header */}
        <div style={{
          padding: '0 24px',
          marginBottom: '35px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: isSidebarOpen ? 'flex-start' : 'center',
          gap: '14px',
          paddingBottom: '24px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.4)'
        }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #2b6166 0%, #1a4246 100%)', 
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '15px',
            fontWeight: '600',
            flexShrink: 0,
            boxShadow: '0 6px 16px rgba(43, 97, 102, 0.2)',
            letterSpacing: '0.5px'
          }}>
            AB
          </div>
          {isSidebarOpen && (
            <div style={{ animation: 'fadeIn 0.3s ease' }}>
              <h2 style={{ fontSize: '16px', margin: 0, fontWeight: '600', color: '#1a3336', letterSpacing: '-0.3px' }}>Aura Beauty</h2>
              <p style={{ fontSize: '9px', margin: '2px 0 0 0', color: '#688c90', fontWeight: '600', letterSpacing: '1.2px' }}>
                ADMIN APPS
              </p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav style={{ padding: '0 14px', flex: 1 }}>
          {menuItems.map((item) => {
            const isActive = pathname === item.path || pathname?.startsWith(item.path + '/');
            return (
              <Link
                key={item.path}
                href={item.path}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '14px 18px',
                  margin: '6px 0',
                  borderRadius: '16px', 
                  background: isActive 
                    ? 'linear-gradient(135deg, #0f7a87 0%, #1794a3 100%)' 
                    : 'transparent',
                  color: isActive ? '#ffffff' : '#4b6163',
                  textDecoration: 'none',
                  transition: 'all 0.3s cubic-bezier(0.25, 1, 0.5, 1)',
                  position: 'relative',
                  boxShadow: isActive ? '0 8px 20px rgba(15, 122, 135, 0.25)' : 'none',
                  border: isActive ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid transparent'
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.5)';
                    e.currentTarget.style.color = '#0f5259';
                    e.currentTarget.style.transform = 'translateX(3px)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = '#4b6163';
                    e.currentTarget.style.transform = 'translateX(0px)';
                  }
                }}
              >
                <span style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  color: isActive ? '#ffffff' : '#6b878a',
                  transition: 'color 0.3s',
                  transform: isActive ? 'scale(1.05)' : 'scale(1)'
                }}>
                  {item.icon}
                </span>
                
                {isSidebarOpen && (
                  <span style={{ 
                    fontSize: '13.5px', 
                    fontWeight: isActive ? '600' : '500', 
                    letterSpacing: '-0.1px',
                    animation: 'fadeIn 0.2s ease'
                  }}>
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Account & Logout */}
        <div style={{ padding: '0 14px', marginTop: 'auto' }}>
          {isSidebarOpen && admin && (
            <div style={{
              padding: '12px 14px',
              background: 'rgba(255, 255, 255, 0.4)',
              borderRadius: '16px',
              marginBottom: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              border: '1px solid rgba(255,255,255,0.5)',
            }}>
              <div style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                background: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '13px',
                fontWeight: '600',
                color: '#0f7a87',
                border: '1px solid rgba(15, 122, 135, 0.2)'
              }}>
                {admin?.name?.charAt(0) || 'A'}
              </div>
              <div style={{ overflow: 'hidden' }}>
                <div style={{ fontSize: '12.5px', fontWeight: '600', color: '#1a3336', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                  {admin?.name || 'Admin'}
                </div>
                <div style={{ fontSize: '10.5px', color: '#6b878a', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                  {admin?.email || 'admin@beauty.com'}
                </div>
              </div>
            </div>
          )}

          <button
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '12px',
              background: 'transparent',
              color: '#6b878a',
              border: 'none',
              borderRadius: '16px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: isSidebarOpen ? 'flex-start' : 'center',
              paddingLeft: isSidebarOpen ? '18px' : '12px',
              gap: '14px',
              fontSize: '13.5px',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(217, 83, 79, 0.08)';
              e.currentTarget.style.color = '#d9534f';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = '#6b878a';
            }}
          >
            <LogOut size={16} strokeWidth={2.2} />
            {isSidebarOpen && <span style={{ fontWeight: '500' }}>Logout</span>}
          </button>
        </div>

        {/* Toggle Button */}
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          style={{
            position: 'absolute',
            right: '-12px',
            top: '38px',
            width: '26px',
            height: '26px',
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.7)',
            background: '#ffffff',
            color: '#4b6163',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
            zIndex: 1001,
            transition: 'transform 0.2s, background 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = '#f0f7f8'}
          onMouseLeave={(e) => e.currentTarget.style.background = '#ffffff'}
        >
          {isSidebarOpen ? <ChevronLeft size={14} strokeWidth={2.5} /> : <ChevronRight size={14} strokeWidth={2.5} />}
        </button>
      </aside>

      {/* ============================================================
          MAIN CONTENT
          ============================================================ */}
      <div style={{
        marginLeft: isSidebarOpen ? '260px' : '80px',
        flex: 1,
        padding: '35px',
        transition: 'margin-left 0.4s cubic-bezier(0.25, 1, 0.5, 1)',
        minHeight: '100vh',
      }}>
        {/* ✅✅✅ ဒီနေရာမှာ AdminHeader Component ကို သုံးပါ ✅✅✅ */}
        <AdminHeader 
          userName={admin?.name || 'Admin User'} 
          notificationCount={5} 
        />

        {/* Page Content */}
        <main style={{ animation: 'fadeIn 0.4s ease' }}>
          {children}
        </main>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}} />
    </div>
  );
}
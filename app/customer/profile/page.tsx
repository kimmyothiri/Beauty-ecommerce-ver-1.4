// app/customer/profile/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  FiEdit2, 
  FiPackage, 
  FiSettings, 
  FiUser, 
  FiMail, 
  FiPhone, 
  FiMapPin, 
  FiActivity, 
  FiAlertTriangle,
  FiArrowLeft // Import the back arrow icon
} from 'react-icons/fi';

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({
    customer_name: '',
    username: '',
    email: '',
    phone_number: '',
    address: '',
    skin_type: '',
    allergies: ''
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    const token = localStorage.getItem('customerToken');
    if (!token) {
      router.push('/customer/login');
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/customer/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setProfile({
        customer_name: data.customer_name || '',
        username: data.username || '',
        email: data.email || '',
        phone_number: data.phone_number || '',
        address: data.address || '',
        skin_type: data.skin_type || '',
        allergies: data.allergies || ''
      });
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false); 
    }
  };

  if (loading) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        background: '#fafcfd',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: '#008cb7',
        fontSize: '16px',
        fontWeight: '500'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '24px',
            height: '24px',
            border: '2.5px solid #e1eaf0',
            borderTopColor: '#008cb7',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite'
          }} />
          Loading profile...
        </div>
        <style dangerouslySetInnerHTML={{ __html: `@keyframes spin { to { transform: rotate(360deg); } }` }} />
      </div>
    );
  }

  return (
    <div style={{ 
      minHeight: '100vh',
      background: 'radial-gradient(circle at 10% 20%, rgba(0, 140, 183, 0.05) 0%, transparent 45%), radial-gradient(circle at 90% 80%, rgba(3, 20, 70, 0.03) 0%, transparent 50%), linear-gradient(135deg, #f5f9fc 0%, #ffffff 100%)',
      padding: '60px 20px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      position: 'relative'
    }}>
      
      <div style={{
        maxWidth: '720px',
        margin: '0 auto',
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
        borderRadius: '24px',
        padding: '40px',
        boxShadow: '0 20px 40px rgba(11, 126, 182, 0.04)',
        border: '1px solid rgba(238, 245, 248, 0.7)',
        position: 'relative' // Added relative positioning for the absolute back button
      }}>
        
        {/* ===== BACK TO HOME / HOMEPAGE BUTTON ===== */}
        <button
          onClick={() => router.push('/customer')} // Navigates to the homepage
          style={{
            position: 'absolute',
            top: '24px',
            left: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: 'transparent',
            border: 'none',
            color: '#607d8b',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            padding: '8px 12px',
            borderRadius: '8px',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = '#008cb7';
            e.currentTarget.style.background = '#eef8fc';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = '#607d8b';
            e.currentTarget.style.background = 'transparent';
          }}
        >
          <FiArrowLeft size={16} />
          Home
        </button>

        {/* ===== HEADER HERO SECTION ===== */}
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          textAlign: 'center', 
          marginBottom: '40px',
          borderBottom: '1px solid #eef5f8',
          paddingBottom: '32px',
          marginTop: '16px' // Added tiny margin to avoid collision with the home button
        }}>
          <div style={{
            width: '100px',
            height: '100px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #eef8fc 0%, #d8eff7 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px',
            color: '#008cb7',
            boxShadow: '0 8px 24px rgba(0, 140, 183, 0.1)'
          }}>
            <FiUser size={44} />
          </div>

          <h1 style={{ 
            fontSize: '26px', 
            fontWeight: '700', 
            color: '#031446',
            margin: '0 0 4px 0',
            letterSpacing: '-0.5px'
          }}>
            {profile.customer_name}
          </h1>
          <p style={{ 
            fontSize: '14px',
            color: '#008cb7', 
            fontWeight: '600',
            background: '#eef8fc',
            padding: '4px 12px',
            borderRadius: '20px',
            margin: 0
          }}>
            @{profile.username}
          </p>
        </div>

        {/* ===== DATA SECTION ===== */}
        <div>
          <h2 style={{ 
            fontSize: '15px', 
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginBottom: '24px', 
            color: '#031446',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <span style={{ width: '3px', height: '15px', background: '#008cb7', borderRadius: '2px' }}></span>
            Account Credentials
          </h2>
          
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: '1fr', 
            gap: '18px',
            marginBottom: '36px'
          }}>
            
            {/* Full Name */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              padding: '16px 20px',
              background: '#f8fafc',
              border: '1px solid #eef5f8',
              borderRadius: '14px'
            }}>
              <div style={{ color: '#607d8b', display: 'flex' }}><FiUser size={18} /></div>
              <div style={{ flex: 1 }}>
                <span style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#78909c', textTransform: 'uppercase', marginBottom: '2px' }}>Full Name</span>
                <span style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#031446' }}>{profile.customer_name}</span>
              </div>
            </div>

            {/* Email */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              padding: '16px 20px',
              background: '#f8fafc',
              border: '1px solid #eef5f8',
              borderRadius: '14px'
            }}>
              <div style={{ color: '#607d8b', display: 'flex' }}><FiMail size={18} /></div>
              <div style={{ flex: 1 }}>
                <span style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#78909c', textTransform: 'uppercase', marginBottom: '2px' }}>Email Address</span>
                <span style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#031446' }}>{profile.email}</span>
              </div>
            </div>

            {/* Phone Number */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              padding: '16px 20px',
              background: '#f8fafc',
              border: '1px solid #eef5f8',
              borderRadius: '14px'
            }}>
              <div style={{ color: '#607d8b', display: 'flex' }}><FiPhone size={18} /></div>
              <div style={{ flex: 1 }}>
                <span style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#78909c', textTransform: 'uppercase', marginBottom: '2px' }}>Phone Number</span>
                <span style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: profile.phone_number ? '#031446' : '#90a4ae', fontStyle: profile.phone_number ? 'normal' : 'italic' }}>
                  {profile.phone_number || 'Not provided'}
                </span>
              </div>
            </div>

            {/* Address */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              padding: '16px 20px',
              background: '#f8fafc',
              border: '1px solid #eef5f8',
              borderRadius: '14px'
            }}>
              <div style={{ color: '#607d8b', display: 'flex' }}><FiMapPin size={18} /></div>
              <div style={{ flex: 1 }}>
                <span style={{ display: 'block', fontSize: '11px', fontWeight: '600', color: '#78909c', textTransform: 'uppercase', marginBottom: '2px' }}>Shipping Address</span>
                <span style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: profile.address ? '#031446' : '#90a4ae', fontStyle: profile.address ? 'normal' : 'italic' }}>
                  {profile.address || 'Not provided'}
                </span>
              </div>
            </div>

          </div>

          <h2 style={{ 
            fontSize: '15px', 
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginBottom: '24px', 
            color: '#031446',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <span style={{ width: '3px', height: '15px', background: '#008cb7', borderRadius: '2px' }}></span>
            Beauty & Skin Profile
          </h2>

          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', 
            gap: '18px',
            marginBottom: '40px'
          }}>
            {/* Skin Type */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              padding: '16px 20px',
              background: '#f0f9fc',
              border: '1px solid #d0ebf5',
              borderRadius: '14px'
            }}>
              <div style={{ color: '#008cb7', display: 'flex' }}><FiActivity size={20} /></div>
              <div style={{ flex: 1 }}>
                <span style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#008cb7', textTransform: 'uppercase', marginBottom: '2px' }}>Skin Type</span>
                <span style={{ display: 'block', fontSize: '15px', fontWeight: '600', color: '#031446' }}>
                  {profile.skin_type || 'Not specified'}
                </span>
              </div>
            </div>

            {/* Allergies */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              padding: '16px 20px',
              background: profile.allergies && profile.allergies.toLowerCase() !== 'none' ? '#fff9f9' : '#f8fafc',
              border: profile.allergies && profile.allergies.toLowerCase() !== 'none' ? '1px solid #fcdbdb' : '1px solid #eef5f8',
              borderRadius: '14px'
            }}>
              <div style={{ color: profile.allergies && profile.allergies.toLowerCase() !== 'none' ? '#ff4757' : '#607d8b', display: 'flex' }}><FiAlertTriangle size={20} /></div>
              <div style={{ flex: 1 }}>
                <span style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: profile.allergies && profile.allergies.toLowerCase() !== 'none' ? '#ff4757' : '#78909c', textTransform: 'uppercase', marginBottom: '2px' }}>Allergies / Concerns</span>
                <span style={{ display: 'block', fontSize: '15px', fontWeight: '600', color: '#031446' }}>
                  {profile.allergies || 'None'}
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* ===== ACTION BUTTONS TOOLBAR ===== */}
        <div style={{ 
          display: 'flex', 
          flexWrap: 'wrap',
          gap: '14px', 
          marginTop: '32px', 
          paddingTop: '32px', 
          borderTop: '1px solid #eef5f8' 
        }}>
          {/* Edit Profile Button */}
          <button
            onClick={() => router.push('/customer/profile/edit')}
            style={{
              flex: '2 1 240px',
              padding: '14px',
              background: '#008cb7',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              fontSize: '15px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 4px 12px rgba(0, 140, 183, 0.25)',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#007296'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = '#008cb7'; }}
          >
            <FiEdit2 size={16} />
            Edit Profile
          </button>
          
          {/* My Orders Button */}
          <button
            onClick={() => router.push('/customer/orders')}
            style={{
              flex: '1 1 140px',
              padding: '14px',
              background: 'white',
              border: '2px solid #008cb7',
              borderRadius: '12px',
              color: '#008cb7',
              cursor: 'pointer',
              fontSize: '15px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#eef8fc'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'white'; }}
          >
            <FiPackage size={16} />
            My Orders
          </button>

          {/* Settings Button */}
          <button
            onClick={() => router.push('/customer/settings')}
            style={{
              flex: '1 1 140px',
              padding: '14px',
              background: '#f1f5f9',
              color: '#475569',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              fontSize: '15px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#e2e8f0'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = '#f1f5f9'; }}
          >
            <FiSettings size={16} />
            Settings
          </button>
          
        </div>
      </div>
    </div>
  );
}
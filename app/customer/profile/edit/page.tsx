// app/customer/profile/edit/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import { FiArrowLeft, FiSave } from 'react-icons/fi';

export default function EditProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    customer_name: '',
    username: '',
    email: '',
    phone_number: '',
    address: '',
    skin_type: '',
    allergies: ''
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/customer/login');
      return;
    }

    if (isAuthenticated) {
      fetchProfile();
    }
  }, [isAuthenticated, authLoading]);

  const fetchProfile = async () => {
    const token = localStorage.getItem('customerToken');
    if (!token) {
      router.push('/customer/login');
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/customer/profile', {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!res.ok) throw new Error('Failed to fetch profile');

      const data = await res.json();
      setFormData({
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
      setError('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    const token = localStorage.getItem('customerToken');
    if (!token) {
      router.push('/customer/login');
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/customer/profile', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to update profile');
      }

      // ✅ Update user data in localStorage
      const currentUser = JSON.parse(localStorage.getItem('customerUser') || '{}');
      const updatedUser = { ...currentUser, ...formData };
      localStorage.setItem('customerUser', JSON.stringify(updatedUser));

      // ✅ Show success message
      setSuccess('Profile updated successfully! 🎉');
      
      // ✅ Redirect after 2 seconds
      setTimeout(() => {
        router.push('/customer/profile');
      }, 2000);

    } catch (error: any) {
      setError(error.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafcfd]">
        <div className="text-center flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-[3px] border-[#e1eaf0] border-t-[#008cb7] rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-[#008cb7]">Loading fields...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

 
 return (
    // ✨ FIX: Switched from 'fixed inset-0' to a standard dynamic layout block.
    // 'w-full min-h-[calc(100vh-80px)] overflow-y-visible' removes viewport traps completely.
    <div className="w-full min-h-[calc(100vh-80px)] bg-gradient-to-br from-[#f5f9fc] via-white to-[#f5f9fc] px-4 py-12 flex flex-col items-center relative overflow-y-visible">
      
      {/* Background ambient alive layers */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-radial from-[rgba(0,140,183,0.04)] to-transparent pointer-events-none blur-2xl" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-radial from-[rgba(3,20,70,0.02)] to-transparent pointer-events-none blur-2xl" />

      {/* Main Form wrapper card */}
      {/* ✨ FIX: Added explicit 'pb-24' to guarantee extra scrolling space beneath the form submit buttons */}
      <div className="max-w-2xl w-full pb-24 relative z-10">
        
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={() => router.push('/customer/profile')}
            className="p-2.5 bg-white border border-[#eef5f8] text-[#031446] hover:text-[#008cb7] hover:shadow-sm rounded-xl transition-all duration-200"
          >
            <FiArrowLeft className="text-lg" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-[#031446] tracking-tight">Edit Profile</h1>
            <p className="text-xs text-[#78909c] font-medium mt-0.5">Modify your credentials and beauty configurations</p>
          </div>
        </div>

        {/* Form Container */}
        <div className="bg-white rounded-2xl border border-[#eef5f8] shadow-[0_20px_40px_rgba(11,126,182,0.03)] p-6 md:p-8">
          {error && (
            <div className="bg-red-50/70 border border-red-100 text-red-600 p-4 rounded-xl mb-6 flex items-center gap-3 text-sm font-medium">
              <span>⚠️</span>
              {error}
            </div>
          )}

          {success && (
            <div className="bg-[#f0f9fc] border border-[#d0ebf5] text-[#008cb7] p-4 rounded-xl mb-6 flex items-center gap-3 text-sm font-medium">
              <span>✨</span>
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-[#031446] uppercase tracking-wider mb-2">
                Full Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                name="customer_name"
                value={formData.customer_name}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 bg-[#f8fafc] border border-[#eef5f8] text-[#031446] text-sm rounded-xl focus:bg-white focus:ring-2 focus:ring-[#008cb7]/20 focus:border-[#008cb7] outline-none transition-all duration-200"
                placeholder="Enter your full name"
              />
            </div>

            {/* Username */}
            <div>
              <label className="block text-xs font-bold text-[#031446] uppercase tracking-wider mb-2">
                Username <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 bg-[#f8fafc] border border-[#eef5f8] text-[#031446] text-sm rounded-xl focus:bg-white focus:ring-2 focus:ring-[#008cb7]/20 focus:border-[#008cb7] outline-none transition-all duration-200"
                placeholder="Enter your username"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-bold text-[#031446] uppercase tracking-wider mb-2">
                Email <span className="text-red-400">*</span>
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 bg-[#f8fafc] border border-[#eef5f8] text-[#031446] text-sm rounded-xl focus:bg-white focus:ring-2 focus:ring-[#008cb7]/20 focus:border-[#008cb7] outline-none transition-all duration-200"
                placeholder="Enter your email"
              />
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-xs font-bold text-[#031446] uppercase tracking-wider mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                name="phone_number"
                value={formData.phone_number}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-[#f8fafc] border border-[#eef5f8] text-[#031446] text-sm rounded-xl focus:bg-white focus:ring-2 focus:ring-[#008cb7]/20 focus:border-[#008cb7] outline-none transition-all duration-200"
                placeholder="Enter your phone number"
              />
            </div>

            {/* Address */}
            <div>
              <label className="block text-xs font-bold text-[#031446] uppercase tracking-wider mb-2">
                Address
              </label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                rows={3}
                className="w-full px-4 py-3 bg-[#f8fafc] border border-[#eef5f8] text-[#031446] text-sm rounded-xl focus:bg-white focus:ring-2 focus:ring-[#008cb7]/20 focus:border-[#008cb7] outline-none transition-all duration-200 resize-none"
                placeholder="Enter your active shipping address"
              />
            </div>

            {/* Separator line for aesthetic clarity */}
            <div className="h-px bg-[#eef5f8] my-6" />

            {/* Skin Type */}
            <div>
              <label className="block text-xs font-bold text-[#008cb7] uppercase tracking-wider mb-2">
                Skin Type configuration
              </label>
              <select
                name="skin_type"
                value={formData.skin_type}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-[#f0f9fc] border border-[#d0ebf5] text-[#031446] text-sm rounded-xl focus:bg-white focus:ring-2 focus:ring-[#008cb7]/20 focus:border-[#008cb7] outline-none transition-all duration-200 cursor-pointer appearance-none"
                style={{ backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23008cb7\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3cpolyline points=\'6 9 12 15 18 9\'%3e%3c/polyline%3e%3c/svg%3e")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 16px center', backgroundSize: '16px' }}
              >
                <option value="">Select your skin type</option>
                <option value="Normal">Normal</option>
                <option value="Dry">Dry</option>
                <option value="Oily">Oily</option>
                <option value="Combination">Combination</option>
                <option value="Sensitive">Sensitive</option>
                <option value="Acne-prone">Acne-prone</option>
              </select>
            </div>

            {/* Allergies */}
            <div>
              <label className="block text-xs font-bold text-[#031446] uppercase tracking-wider mb-2">
                Allergies / Reactive Concerns
              </label>
              <input
                type="text"
                name="allergies"
                value={formData.allergies}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-[#f8fafc] border border-[#eef5f8] text-[#031446] text-sm rounded-xl focus:bg-white focus:ring-2 focus:ring-[#008cb7]/20 focus:border-[#008cb7] outline-none transition-all duration-200"
                placeholder="e.g., Nuts, Dairy, Fragrance, Alpha Hydroxy Acids"
              />
              <p className="text-xs text-[#78909c] mt-1.5 font-medium pl-1">
                List any dermal sensitivities or ingredient restrictions
              </p>
            </div>

            {/* Buttons Toolbar */}
            <div className="flex gap-4 pt-6 border-t border-[#eef5f8]">
              <button
                type="submit"
                disabled={saving}
                className="flex-[2] flex items-center justify-center gap-2 px-6 py-3.5 bg-[#008cb7] text-white rounded-xl font-semibold text-sm shadow-[0_4px_12px_rgba(0,140,183,0.2)] hover:bg-[#007296] transition-all duration-200 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Saving...
                  </>
                ) : (
                  <>
                    <FiSave />
                    Save Changes
                  </>
                )}
              </button>
              
              <button
                type="button"
                onClick={() => router.push('/customer/profile')}
                className="flex-[1] px-6 py-3.5 border-2 border-[#eef5f8] text-[#475569] font-semibold text-sm rounded-xl hover:bg-[#f1f5f9] transition-all duration-200"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
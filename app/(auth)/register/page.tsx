'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface FormData {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  agreeTerms: boolean;
}

interface Errors {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  agreeTerms: string;
  general?: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [touched, setTouched] = useState<{ [key: string]: boolean }>({});
  const [apiError, setApiError] = useState<string>('');
  
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false
  });

  // ============ VALIDATION FUNCTIONS ============
  
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    return emailRegex.test(email);
  };

  const validatePhone = (phone: string): boolean => {
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.length >= 10 && cleaned.length <= 15;
  };

  const validatePassword = (password: string): { 
    isValid: boolean; 
    errors: string[] 
  } => {
    const errors: string[] = [];
    
    if (password.length < 8) {
      errors.push('At least 8 characters');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('At least one lowercase letter');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('At least one uppercase letter');
    }
    if (!/\d/.test(password)) {
      errors.push('At least one number');
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('At least one special character (!@#$%^&*)');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  };

  const validateUsername = (username: string): boolean => {
    const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
    return usernameRegex.test(username);
  };

  const validateName = (name: string): boolean => {
    const nameRegex = /^[a-zA-Z\s-]{2,50}$/;
    return nameRegex.test(name.trim());
  };

  // ============ FIELD VALIDATION ============
  
  const validateField = (name: string, value: any): string => {
    switch (name) {
      case 'firstName':
        if (!value || value.trim().length === 0) {
          return 'First name is required';
        }
        if (!validateName(value)) {
          return 'First name must be 2-50 characters and contain only letters, spaces, and hyphens';
        }
        return '';

      case 'lastName':
        if (!value || value.trim().length === 0) {
          return 'Last name is required';
        }
        if (!validateName(value)) {
          return 'Last name must be 2-50 characters and contain only letters, spaces, and hyphens';
        }
        return '';

      case 'username':
        if (!value || value.trim().length === 0) {
          return 'Username is required';
        }
        if (!validateUsername(value)) {
          return 'Username must be 3-20 characters and contain only letters, numbers, and underscores';
        }
        return '';

      case 'email':
        if (!value || value.trim().length === 0) {
          return 'Email address is required';
        }
        if (!validateEmail(value)) {
          return 'Please enter a valid email address (e.g., name@domain.com)';
        }
        return '';

      case 'phone':
        if (!value || value.trim().length === 0) {
          return 'Phone number is required';
        }
        if (!validatePhone(value)) {
          return 'Please enter a valid phone number (10-15 digits)';
        }
        return '';

      case 'password':
        if (!value) {
          return 'Password is required';
        }
        const passwordValidation = validatePassword(value);
        if (!passwordValidation.isValid) {
          return `Password must have: ${passwordValidation.errors.join(', ')}`;
        }
        return '';

      case 'confirmPassword':
        if (!value) {
          return 'Please confirm your password';
        }
        if (value !== formData.password) {
          return 'Passwords do not match';
        }
        return '';

      case 'agreeTerms':
        if (!value) {
          return 'You must agree to the Terms & Conditions';
        }
        return '';

      default:
        return '';
    }
  };

  // ============ GET FIELD ERROR ============
  const getFieldError = (fieldName: string): string => {
    const error = validateField(fieldName, formData[fieldName as keyof FormData]);
    if (touched[fieldName] && error) {
      return error;
    }
    return '';
  };

  // ============ HANDLE CHANGE ============
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    
    setFormData(prev => ({
      ...prev,
      [name]: val
    }));

    setTouched(prev => ({
      ...prev,
      [name]: true
    }));

    // Clear API error when user types
    if (apiError) setApiError('');
  };

  // ============ HANDLE BLUR ============
  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name } = e.target;
    setTouched(prev => ({
      ...prev,
      [name]: true
    }));
  };

  // ============ HANDLE SUBMIT ============
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setApiError('');
    
    // Mark all fields as touched
    const allTouched: { [key: string]: boolean } = {};
    Object.keys(formData).forEach(key => {
      allTouched[key] = true;
    });
    setTouched(allTouched);

    // Validate all fields
    let isValid = true;
    Object.keys(formData).forEach(key => {
      const value = formData[key as keyof FormData];
      const error = validateField(key, value);
      if (error) {
        isValid = false;
      }
    });

    if (!isValid) {
      const firstError = document.querySelector('.error-message');
      if (firstError) {
        firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    try {
      setLoading(true);
      
      // 🔥 MATCH YOUR BACKEND EXPECTED FIELDS
      const registerData = {
        username: formData.username.trim(),
        password: formData.password,
        email: formData.email.trim().toLowerCase(),
        customer_name: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
        phone_number: formData.phone.trim()
        // address: '' // Optional - you can add this later
      };

      console.log('📤 Sending registration data:', registerData);

      const response = await fetch('http://localhost:5000/api/customer/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(registerData)
      });

      const data = await response.json();
      console.log('📥 Response:', data);

      if (!response.ok) {
        // Handle specific API errors from your backend
        if (data.message?.toLowerCase().includes('username')) {
          setTouched(prev => ({ ...prev, username: true }));
          setApiError('Username already exists. Please choose a different one.');
        } else if (data.message?.toLowerCase().includes('email')) {
          setTouched(prev => ({ ...prev, email: true }));
          setApiError('Email already registered. Please use a different email.');
        } else {
          setApiError(data.message || 'Registration failed. Please try again.');
        }
        return;
      }

      // ✅ Success - store token and user data
      if (data.success && data.token) {
        localStorage.setItem('customerToken', data.token);
        localStorage.setItem('customerUser', JSON.stringify(data.user));
        
        alert('✅ Registration successful! Welcome to Beauty Glow!');
        router.push('/customer');
      } else {
        setApiError('Registration failed. Please try again.');
      }
      
    } catch (error: any) {
      console.error('❌ Registration error:', error);
      setApiError(error.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ============ PASSWORD STRENGTH INDICATOR ============
  const getPasswordStrength = (password: string): { 
    strength: 'weak' | 'medium' | 'strong' | 'very-strong';
    color: string;
    label: string;
    score: number;
  } => {
    if (!password) return { strength: 'weak', color: '#e0e0e0', label: 'Not set', score: 0 };
    
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score++;
    
    if (score <= 2) {
      return { strength: 'weak', color: '#ff4757', label: 'Weak', score };
    } else if (score <= 3) {
      return { strength: 'medium', color: '#ffa502', label: 'Medium', score };
    } else if (score <= 4) {
      return { strength: 'strong', color: '#2ed573', label: 'Strong', score };
    } else {
      return { strength: 'very-strong', color: '#1e90ff', label: 'Very Strong', score };
    }
  };

  const passwordStrength = getPasswordStrength(formData.password);

return (
    <div style={{
      minHeight: '100vh',
      // Dynamic, alive background using a multi-point soft ambient radiant glow
      background: 'radial-gradient(circle at 10% 20%, rgba(0, 140, 183, 0.06) 0%, transparent 40%), radial-gradient(circle at 90% 80%, rgba(3, 20, 70, 0.04) 0%, transparent 50%), linear-gradient(135deg, #f4f9fc 0%, #ffffff 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      position: 'relative',
      overflow: 'hidden'
    }}>
      
      <div style={{
        maxWidth: '480px',
        width: '100%',
        background: 'white',
        borderRadius: '20px',
        padding: '44px 40px',
        boxShadow: '0 10px 30px rgba(11, 126, 182, 0.05)', // Soft blue-tinted shadow
        border: '1px solid #eef5f8'
      }}>
        
        {/* ===== LOGO (Recreated from image_35f62d.png) ===== */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            gap: '10px',
            marginBottom: '16px'
          }}>
            {/* Minimal Leaf / Droplet Symbol Icon */}
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              background: '#eef8fc',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <svg width="22" height="26" viewBox="0 0 24 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path 
                  d="M12 2C12 2 4 9 4 16C4 20.4183 7.58172 24 12 24C16.4183 24 20 20.4183 20 16C20 9 12 2 12 2Z" 
                  stroke="#008cb7" 
                  strokeWidth="2.5" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                />
                <path 
                  d="M12 6V20" 
                  stroke="#008cb7" 
                  strokeWidth="2.5" 
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <span style={{
              fontSize: '22px',
              fontWeight: '700',
              color: '#031446', // Deepest Navy palette choice
              letterSpacing: '-0.5px'
            }}>
              Beauty Glow
            </span>
          </div>

          <h2 style={{
            fontSize: '24px',
            fontWeight: '600',
            color: '#031446',
            margin: '0 0 6px 0'
          }}>
            Create your account
          </h2>
          <p style={{
            fontSize: '14px',
            color: '#607d8b',
            margin: 0
          }}>
            It's free and only takes a minute.
          </p>
        </div>

        {/* ===== API ERROR ===== */}
        {apiError && (
          <div style={{
            background: '#fff5f5',
            border: '1px solid #ff4757',
            borderRadius: '10px',
            padding: '12px 16px',
            marginBottom: '20px',
            color: '#ff4757',
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            ⚠️ {apiError}
          </div>
        )}

        {/* ===== FORM ===== */}
        <form onSubmit={handleSubmit}>
          
          {/* First Name */}
          <div style={{ marginBottom: '16px' }} data-field="firstName">
            <input
              type="text"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="First Name *"
              style={{
                width: '100%',
                padding: '13px 16px',
                border: touched.firstName && validateField('firstName', formData.firstName) 
                  ? '2px solid #ff4757' 
                  : touched.firstName && formData.firstName && !validateField('firstName', formData.firstName)
                  ? '2px solid #2ed573'
                  : '2px solid #e1eaf0',
                borderRadius: '10px',
                fontSize: '14px',
                color: '#031446',
                outline: 'none',
                transition: 'all 0.2s ease',
                background: touched.firstName && formData.firstName && !validateField('firstName', formData.firstName)
                  ? '#f0fff4'
                  : '#f7fafc'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#008cb7';
                e.currentTarget.style.background = 'white';
                e.currentTarget.style.boxShadow = '0 0 0 4px rgba(0, 140, 183, 0.1)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none';
                const error = validateField('firstName', formData.firstName);
                if (error) {
                  e.currentTarget.style.borderColor = '#ff4757';
                  e.currentTarget.style.background = '#fff5f5';
                } else if (formData.firstName) {
                  e.currentTarget.style.borderColor = '#2ed573';
                  e.currentTarget.style.background = '#f0fff4';
                } else {
                  e.currentTarget.style.borderColor = '#e1eaf0';
                  e.currentTarget.style.background = '#f7fafc';
                }
              }}
            />
            {touched.firstName && validateField('firstName', formData.firstName) && (
              <p className="error-message" style={{ fontSize: '12px', color: '#ff4757', marginTop: '6px', marginLeft: '2px' }}>
                ⚠️ {validateField('firstName', formData.firstName)}
              </p>
            )}
          </div>

          {/* Last Name */}
          <div style={{ marginBottom: '16px' }} data-field="lastName">
            <input
              type="text"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Last Name *"
              style={{
                width: '100%',
                padding: '13px 16px',
                border: touched.lastName && validateField('lastName', formData.lastName) 
                  ? '2px solid #ff4757' 
                  : touched.lastName && formData.lastName && !validateField('lastName', formData.lastName)
                  ? '2px solid #2ed573'
                  : '2px solid #e1eaf0',
                borderRadius: '10px',
                fontSize: '14px',
                color: '#031446',
                outline: 'none',
                transition: 'all 0.2s ease',
                background: touched.lastName && formData.lastName && !validateField('lastName', formData.lastName)
                  ? '#f0fff4'
                  : '#f7fafc'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#008cb7';
                e.currentTarget.style.background = 'white';
                e.currentTarget.style.boxShadow = '0 0 0 4px rgba(0, 140, 183, 0.1)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none';
                const error = validateField('lastName', formData.lastName);
                if (error) {
                  e.currentTarget.style.borderColor = '#ff4757';
                  e.currentTarget.style.background = '#fff5f5';
                } else if (formData.lastName) {
                  e.currentTarget.style.borderColor = '#2ed573';
                  e.currentTarget.style.background = '#f0fff4';
                } else {
                  e.currentTarget.style.borderColor = '#e1eaf0';
                  e.currentTarget.style.background = '#f7fafc';
                }
              }}
            />
            {touched.lastName && validateField('lastName', formData.lastName) && (
              <p className="error-message" style={{ fontSize: '12px', color: '#ff4757', marginTop: '6px', marginLeft: '2px' }}>
                ⚠️ {validateField('lastName', formData.lastName)}
              </p>
            )}
          </div>

          {/* Username */}
          <div style={{ marginBottom: '16px' }} data-field="username">
            <input
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Username *"
              style={{
                width: '100%',
                padding: '13px 16px',
                border: touched.username && validateField('username', formData.username) 
                  ? '2px solid #ff4757' 
                  : touched.username && formData.username && !validateField('username', formData.username)
                  ? '2px solid #2ed573'
                  : '2px solid #e1eaf0',
                borderRadius: '10px',
                fontSize: '14px',
                color: '#031446',
                outline: 'none',
                transition: 'all 0.2s ease',
                background: touched.username && formData.username && !validateField('username', formData.username)
                  ? '#f0fff4'
                  : '#f7fafc'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#008cb7';
                e.currentTarget.style.background = 'white';
                e.currentTarget.style.boxShadow = '0 0 0 4px rgba(0, 140, 183, 0.1)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none';
                const error = validateField('username', formData.username);
                if (error) {
                  e.currentTarget.style.borderColor = '#ff4757';
                  e.currentTarget.style.background = '#fff5f5';
                } else if (formData.username) {
                  e.currentTarget.style.borderColor = '#2ed573';
                  e.currentTarget.style.background = '#f0fff4';
                } else {
                  e.currentTarget.style.borderColor = '#e1eaf0';
                  e.currentTarget.style.background = '#f7fafc';
                }
              }}
            />
            {touched.username && validateField('username', formData.username) && (
              <p className="error-message" style={{ fontSize: '12px', color: '#ff4757', marginTop: '6px', marginLeft: '2px' }}>
                ⚠️ {validateField('username', formData.username)}
              </p>
            )}
          </div>

          {/* Email */}
          <div style={{ marginBottom: '16px' }} data-field="email">
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Email *"
              style={{
                width: '100%',
                padding: '13px 16px',
                border: touched.email && validateField('email', formData.email) 
                  ? '2px solid #ff4757' 
                  : touched.email && formData.email && !validateField('email', formData.email)
                  ? '2px solid #2ed573'
                  : '2px solid #e1eaf0',
                borderRadius: '10px',
                fontSize: '14px',
                color: '#031446',
                outline: 'none',
                transition: 'all 0.2s ease',
                background: touched.email && formData.email && !validateField('email', formData.email)
                  ? '#f0fff4'
                  : '#f7fafc'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#008cb7';
                e.currentTarget.style.background = 'white';
                e.currentTarget.style.boxShadow = '0 0 0 4px rgba(0, 140, 183, 0.1)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none';
                const error = validateField('email', formData.email);
                if (error) {
                  e.currentTarget.style.borderColor = '#ff4757';
                  e.currentTarget.style.background = '#fff5f5';
                } else if (formData.email) {
                  e.currentTarget.style.borderColor = '#2ed573';
                  e.currentTarget.style.background = '#f0fff4';
                } else {
                  e.currentTarget.style.borderColor = '#e1eaf0';
                  e.currentTarget.style.background = '#f7fafc';
                }
              }}
            />
            {touched.email && validateField('email', formData.email) && (
              <p className="error-message" style={{ fontSize: '12px', color: '#ff4757', marginTop: '6px', marginLeft: '2px' }}>
                ⚠️ {validateField('email', formData.email)}
              </p>
            )}
          </div>

          {/* Phone */}
          <div style={{ marginBottom: '16px' }} data-field="phone">
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Phone Number *"
              style={{
                width: '100%',
                padding: '13px 16px',
                border: touched.phone && validateField('phone', formData.phone) 
                  ? '2px solid #ff4757' 
                  : touched.phone && formData.phone && !validateField('phone', formData.phone)
                  ? '2px solid #2ed573'
                  : '2px solid #e1eaf0',
                borderRadius: '10px',
                fontSize: '14px',
                color: '#031446',
                outline: 'none',
                transition: 'all 0.2s ease',
                background: touched.phone && formData.phone && !validateField('phone', formData.phone)
                  ? '#f0fff4'
                  : '#f7fafc'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#008cb7';
                e.currentTarget.style.background = 'white';
                e.currentTarget.style.boxShadow = '0 0 0 4px rgba(0, 140, 183, 0.1)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none';
                const error = validateField('phone', formData.phone);
                if (error) {
                  e.currentTarget.style.borderColor = '#ff4757';
                  e.currentTarget.style.background = '#fff5f5';
                } else if (formData.phone) {
                  e.currentTarget.style.borderColor = '#2ed573';
                  e.currentTarget.style.background = '#f0fff4';
                } else {
                  e.currentTarget.style.borderColor = '#e1eaf0';
                  e.currentTarget.style.background = '#f7fafc';
                }
              }}
            />
            {touched.phone && validateField('phone', formData.phone) && (
              <p className="error-message" style={{ fontSize: '12px', color: '#ff4757', marginTop: '6px', marginLeft: '2px' }}>
                ⚠️ {validateField('phone', formData.phone)}
              </p>
            )}
          </div>

          {/* Password */}
          <div style={{ marginBottom: '16px' }} data-field="password">
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Password *"
                style={{
                  width: '100%',
                  padding: '13px 16px',
                  paddingRight: '48px',
                  border: touched.password && validateField('password', formData.password) 
                    ? '2px solid #ff4757' 
                    : touched.password && formData.password && !validateField('password', formData.password)
                    ? '2px solid #2ed573'
                    : '2px solid #e1eaf0',
                  borderRadius: '10px',
                  fontSize: '14px',
                  color: '#031446',
                  outline: 'none',
                  transition: 'all 0.2s ease',
                  background: touched.password && formData.password && !validateField('password', formData.password)
                    ? '#f0fff4'
                    : '#f7fafc'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = '#008cb7';
                  e.currentTarget.style.background = 'white';
                  e.currentTarget.style.boxShadow = '0 0 0 4px rgba(0, 140, 183, 0.1)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                  const error = validateField('password', formData.password);
                  if (error) {
                    e.currentTarget.style.borderColor = '#ff4757';
                    e.currentTarget.style.background = '#fff5f5';
                  } else if (formData.password) {
                    e.currentTarget.style.borderColor = '#2ed573';
                    e.currentTarget.style.background = '#f0fff4';
                  } else {
                    e.currentTarget.style.borderColor = '#e1eaf0';
                    e.currentTarget.style.background = '#f7fafc';
                  }
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  color: '#607d8b'
                }}
              >
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                )}
              </button>
            </div>
            
            {touched.password && validateField('password', formData.password) && (
              <p className="error-message" style={{ fontSize: '12px', color: '#ff4757', marginTop: '6px', marginLeft: '2px' }}>
                ⚠️ {validateField('password', formData.password)}
              </p>
            )}

            {/* Password Strength Indicator */}
            {formData.password && !validateField('password', formData.password) && (
              <div style={{ marginTop: '10px', background: '#f4f8fa', padding: '10px', borderRadius: '8px' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '6px'
                }}>
                  <div style={{
                    flex: 1,
                    height: '4px',
                    background: '#e1eaf0',
                    borderRadius: '2px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${(passwordStrength.score / 6) * 100}%`,
                      height: '100%',
                      background: passwordStrength.color,
                      transition: 'width 0.3s ease'
                    }} />
                  </div>
                  <span style={{
                    fontSize: '11px',
                    fontWeight: '600',
                    color: passwordStrength.color
                  }}>
                    {passwordStrength.label}
                  </span>
                </div>
                <div style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 'x 10px',
                  rowGap: '4px'
                }}>
                  <span style={{ fontSize: '11px', color: formData.password.length >= 8 ? '#2ed573' : '#78909c' }}>
                    {formData.password.length >= 8 ? '✓' : '○'} 8+ chars
                  </span>
                  <span style={{ fontSize: '11px', color: /[a-z]/.test(formData.password) ? '#2ed573' : '#78909c' }}>
                    {/[a-z]/.test(formData.password) ? '✓' : '○'} Lowercase
                  </span>
                  <span style={{ fontSize: '11px', color: /[A-Z]/.test(formData.password) ? '#2ed573' : '#78909c' }}>
                    {/[A-Z]/.test(formData.password) ? '✓' : '○'} Uppercase
                  </span>
                  <span style={{ fontSize: '11px', color: /\d/.test(formData.password) ? '#2ed573' : '#78909c' }}>
                    {/\d/.test(formData.password) ? '✓' : '○'} Number
                  </span>
                  <span style={{ fontSize: '11px', color: /[!@#$%^&*(),.?":{}|<>]/.test(formData.password) ? '#2ed573' : '#78909c' }}>
                    {/[!@#$%^&*(),.?":{}|<>]/.test(formData.password) ? '✓' : '○'} Special
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div style={{ marginBottom: '20px' }} data-field="confirmPassword">
            <div style={{ position: 'relative' }}>
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Confirm Password *"
                style={{
                  width: '100%',
                  padding: '13px 16px',
                  paddingRight: '48px',
                  border: touched.confirmPassword && validateField('confirmPassword', formData.confirmPassword) 
                    ? '2px solid #ff4757' 
                    : touched.confirmPassword && formData.confirmPassword && !validateField('confirmPassword', formData.confirmPassword)
                    ? '2px solid #2ed573'
                    : '2px solid #e1eaf0',
                  borderRadius: '10px',
                  fontSize: '14px',
                  color: '#031446',
                  outline: 'none',
                  transition: 'all 0.2s ease',
                  background: touched.confirmPassword && formData.confirmPassword && !validateField('confirmPassword', formData.confirmPassword)
                    ? '#f0fff4'
                    : '#f7fafc'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = '#008cb7';
                  e.currentTarget.style.background = 'white';
                  e.currentTarget.style.boxShadow = '0 0 0 4px rgba(0, 140, 183, 0.1)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                  const error = validateField('confirmPassword', formData.confirmPassword);
                  if (error) {
                    e.currentTarget.style.borderColor = '#ff4757';
                    e.currentTarget.style.background = '#fff5f5';
                  } else if (formData.confirmPassword) {
                    e.currentTarget.style.borderColor = '#2ed573';
                    e.currentTarget.style.background = '#f0fff4';
                  } else {
                    e.currentTarget.style.borderColor = '#e1eaf0';
                    e.currentTarget.style.background = '#f7fafc';
                  }
                }}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                style={{
                  position: 'absolute',
                  right: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  color: '#607d8b'
                }}
              >
                {showConfirmPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                )}
              </button>
            </div>
            {touched.confirmPassword && validateField('confirmPassword', formData.confirmPassword) && (
              <p className="error-message" style={{ fontSize: '12px', color: '#ff4757', marginTop: '6px', marginLeft: '2px' }}>
                ⚠️ {validateField('confirmPassword', formData.confirmPassword)}
              </p>
            )}
          </div>

          {/* Terms Checkbox */}
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            marginBottom: '24px'
          }} data-field="agreeTerms">
            <input
              type="checkbox"
              name="agreeTerms"
              checked={formData.agreeTerms}
              onChange={handleChange}
              onBlur={handleBlur}
              style={{
                width: '18px',
                height: '18px',
                marginTop: '1px',
                accentColor: '#008cb7',
                cursor: 'pointer'
              }}
            />
            <label style={{
              fontSize: '13px',
              color: '#607d8b',
              marginLeft: '10px',
              lineHeight: '1.4'
            }}>
              I agree to the{' '}
              <Link href="/terms" style={{ color: '#008cb7', textDecoration: 'none', fontWeight: '500' }}>
                Terms and Conditions
              </Link>{' '}
              and{' '}
              <Link href="/privacy" style={{ color: '#008cb7', textDecoration: 'none', fontWeight: '500' }}>
                Privacy Policy
              </Link> *
            </label>
          </div>
          {touched.agreeTerms && validateField('agreeTerms', formData.agreeTerms) && (
            <p className="error-message" style={{ fontSize: '12px', color: '#ff4757', marginTop: '-16px', marginBottom: '24px', marginLeft: '28px' }}>
              ⚠️ {validateField('agreeTerms', formData.agreeTerms)}
            </p>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '14px',
              background: loading ? '#b3deed' : '#008cb7', // Dynamic palette state based on image_35f213.png
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: loading ? 'none' : '0 4px 12px rgba(0, 140, 183, 0.2)'
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.currentTarget.style.background = '#007296';
              }
            }}
            onMouseLeave={(e) => {
              if (!loading) {
                e.currentTarget.style.background = '#008cb7';
              }
            }}
          >
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                <span style={{
                  display: 'inline-block',
                  width: '16px',
                  height: '16px',
                  border: '2px solid white',
                  borderTop: '2px solid transparent',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite'
                }} />
                Creating Account...
              </span>
            ) : (
              'Sign up'
            )}
          </button>
        </form>

        {/* Sign In Footer Link */}
        <div style={{ marginTop: '28px', textAlign: 'center' }}>
          <p style={{ fontSize: '14px', color: '#607d8b', margin: 0 }}>
            Already have an account?{' '}
            <Link href="/login" style={{
              color: '#008cb7',
              fontWeight: '600',
              textDecoration: 'none'
            }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
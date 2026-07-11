// app/auth/login/page.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';

export default function CustomerLogin() {
  const router = useRouter();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // ✅ Original login execution logic kept intact
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login(formData.username, formData.password);
      router.push('/customer');
    } catch (err: any) {
      setError(err.message || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes liquidBg {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes blobMove-1 {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(40px, -60px) scale(1.15); }
        }
        @keyframes blobMove-2 {
          0%, 100% { transform: translate(0px, 0px) scale(1.1); }
          50% { transform: translate(-50px, 50px) scale(0.9); }
        }
        input:focus {
          border-color: #008daf !important;
          background-color: #ffffff !important;
          box-shadow: 0 0 0 4px rgba(0, 141, 175, 0.15) !important;
        }
        button:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 28px -5px rgba(0, 141, 175, 0.35) !important;
          filter: brightness(1.05);
        }
      `}} />

      {/* Background Liquid Blobs using Palette image_0ecbdf.png */}
      <div style={{ ...styles.glowBlob, top: '-5%', left: '-5%', background: 'radial-gradient(circle, #cde7ef 0%, rgba(255,255,255,0) 75%)', animation: 'blobMove-1 14s ease-in-out infinite' }} />
      <div style={{ ...styles.glowBlob, bottom: '-5%', right: '-5%', background: 'radial-gradient(circle, #a7dfea 0%, rgba(255,255,255,0) 75%)', animation: 'blobMove-2 16s ease-in-out infinite' }} />

      <div style={styles.card}>
        
        {/* Header containing your exact requested SVG Brand Logo */}
        <div style={styles.header}>
          <div style={styles.iconCircle}>
            <svg className="w-6 h-6 text-teal-600" fill="none" stroke="#008daf" strokeWidth="2.3" viewBox="0 0 24 24" style={{ width: '26px', height: '26px' }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v18M12 3c2 4 6 6 6 10s-3.5 6-6 8M12 3c-2 4-6 6-6 10s3.5 6 6 8" />
            </svg>
          </div>
          <h1 style={styles.title}>Welcome Back!</h1>
          <p style={styles.subtitle}>Sign in to your account</p>
        </div>

        {error && (
          <div style={styles.errorBox}>
            <span style={{ fontSize: '16px' }}>⚠️</span> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          
          {/* Username / Email Field */}
          <div style={styles.inputGroup}>
            <label style={styles.label}>Username or Email</label>
            <input
              type="text"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
              style={styles.input}
              placeholder="Enter your username"
            />
          </div>
          
          {/* Password Field */}
          <div style={styles.inputGroup}>
            <div style={styles.flexRow}>
              <label style={styles.label}>Password</label>
              <Link href="/customer/forgot-password" style={styles.forgotLink}>
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
              style={styles.input}
              placeholder="Enter your password"
            />
          </div>
          
          {/* Submit Button */}
          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Footer Switching Area */}
        <div style={styles.footerDivider}>
          <p style={styles.footerText}>Don't have an account?</p>
          <Link href="/register" style={styles.signupLink}>
            Create new account →
          </Link>
        </div>

      </div>
    </div>
  );
}

// 🎨 Clean, high-end premium interface stylesheet using colors from palette image_0ecbdf.png
const styles = {
  container: {
    minHeight: '100vh',
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative' as const,
    overflow: 'hidden' as const,
    padding: '24px 16px',
    boxSizing: 'border-box' as const,
    backgroundImage: 'linear-gradient(-45deg, #f0f8fa, #e6f4f7, #f7fbfc, #edf7f9)',
    backgroundSize: '400% 400%',
    animation: 'liquidBg 12s ease infinite',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  glowBlob: {
    position: 'absolute' as const,
    width: '580px',
    height: '580px',
    borderRadius: '50%',
    filter: 'blur(90px)',
    opacity: 0.7,
    zIndex: 1,
  },
  card: {
    position: 'relative' as const,
    zIndex: 10,
    maxWidth: '430px',
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    backdropFilter: 'blur(25px)',
    WebkitBackdropFilter: 'blur(25px)',
    borderRadius: '24px',
    padding: '40px 36px',
    boxShadow: '0 25px 50px -12px rgba(0, 141, 175, 0.06), 0 0 0 1px rgba(255, 255, 255, 0.6)',
    border: '1px solid rgba(255, 255, 255, 0.5)',
    boxSizing: 'border-box' as const,
  },
  header: {
    textAlign: 'center' as const,
    marginBottom: '28px',
  },
  iconCircle: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    backgroundColor: '#edf7f9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px auto',
    boxShadow: '0 8px 20px -4px rgba(167, 223, 234, 0.4)',
  },
  title: {
    fontSize: '1.6rem',
    fontWeight: 700,
    color: '#0f172a',
    letterSpacing: '-0.02em',
    margin: '0 0 6px 0',
  },
  subtitle: {
    fontSize: '0.875rem',
    color: '#64748b',
    margin: 0,
  },
  errorBox: {
    backgroundColor: '#fff5f5',
    border: '1px solid #fee2e2',
    color: '#e11d48',
    padding: '12px 16px',
    borderRadius: '12px',
    marginBottom: '20px',
    fontSize: '0.875rem',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '20px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '6px',
  },
  flexRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: '0.85rem',
    fontWeight: 500,
    color: '#334155',
  },
  forgotLink: {
    fontSize: '0.8rem',
    color: '#008daf',
    textDecoration: 'none',
    fontWeight: 500,
  },
  input: {
    width: '100%',
    padding: '12px 16px',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    fontSize: '0.95rem',
    backgroundColor: '#f8fafc',
    color: '#0f172a',
    outline: 'none',
    transition: 'all 0.2s ease-in-out',
    boxSizing: 'border-box' as const,
  },
  button: {
    width: '100%',
    padding: '14px',
    backgroundColor: '#008daf',
    color: '#ffffff',
    border: 'none',
    borderRadius: '12px',
    fontSize: '0.975rem',
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: '8px',
    boxShadow: '0 10px 25px -6px rgba(0, 141, 175, 0.3)',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  footerDivider: {
    marginTop: '28px',
    paddingTop: '20px',
    borderTop: '1px solid #f1f5f9',
    textAlign: 'center' as const,
  },
  footerText: {
    fontSize: '0.85rem',
    color: '#64748b',
    margin: '0 0 6px 0',
  },
  signupLink: {
    color: '#008daf',
    textDecoration: 'none',
    fontSize: '0.9rem',
    fontWeight: 600,
  }
};
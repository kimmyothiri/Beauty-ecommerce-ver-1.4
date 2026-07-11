'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // 🔗 URL ထဲက ပါလာတဲ့ ?token=... ကို အလိုအလျောက် ဖမ်းယူခြင်း
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    // အကယ်၍ URL မှာ Token မပါလာဘူးဆိုရင် လုံခြုံရေးအရ Login Page ကို ပြန်မောင်းထုတ်မယ်
    if (!token) {
      setError('Invalid or expired password reset token.');
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      // 🚀 အနာဂတ်မှာ မင်းရဲ့ Backend API ဆီ Token ရော Password အသစ်ပါ လှမ်းပို့မယ့်နေရာ
      // const res = await fetch('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) });
      
      await new Promise((resolve) => setTimeout(resolve, 1500)); // Simulating API Call
      
      setMessage('Your password has been successfully reset!');
      setTimeout(() => {
        router.push('/login'); // ၃ စက္ကန့်ပြည့်ရင် Login ဝင်ဖို့ ပြန်ပို့ပေးမယ်
      }, 3000);
    } catch (err: any) {
      setError('Failed to reset password. Please request a new link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <div style={styles.iconCircle}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ff758f" strokeWidth="2.5">
            <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
          </svg>
        </div>
        <h1 style={styles.title}>Reset Password</h1>
        <p style={styles.subtitle}>Enter your new safe password below</p>
      </div>

      {error && <div style={styles.errorBox}>⚠️ {error}</div>}
      {message && <div style={styles.successBox}>✅ {message} Redirecting to Sign In...</div>}

      {!error && (
        <form onSubmit={handleSubmit} style={styles.form}>
          {/* New Password Input */}
          <div style={styles.inputGroup}>
            <label style={styles.label}>New Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
              placeholder="••••••••"
              required
            />
          </div>

          {/* Confirm Password Input */}
          <div style={styles.inputGroup}>
            <label style={styles.label}>Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              style={styles.input}
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" disabled={loading || !!message} style={styles.button}>
            {loading ? 'Updating Password...' : 'Reset Password'}
          </button>
        </form>
      )}

      <p style={styles.footerText}>
        <Link href="/login" style={styles.link}>Back to Sign In</Link>
      </p>
    </div>
  );
}

// Next.js App Router static optimization errors ကို ကာကွယ်ဖို့ Suspense နဲ့ ပတ်ပေးရပါတယ်
export default function ResetPasswordPage() {
  return (
    <div style={styles.container}>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes liquidBg { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
        input:focus { border-color: #ff758f !important; background-color: #ffffff !important; box-shadow: 0 0 0 4px rgba(255, 117, 143, 0.15) !important; }
        button:hover { transform: translateY(-2px); box-shadow: 0 10px 25px -6px rgba(255, 117, 143, 0.45) !important; }
      `}} />
      <Suspense fallback={<div style={{color: '#ff758f'}}>Loading layout context...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}

const styles = {
  container: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundImage: 'linear-gradient(-45deg, #fff5f5, #fffbeb, #faf5ff, #fff1f2)', backgroundSize: '400% 400%', animation: 'liquidBg 12s ease infinite', fontFamily: '-apple-system, sans-serif', padding: '16px' },
  card: { maxWidth: '420px', width: '100%', backgroundColor: 'rgba(255, 255, 255, 0.82)', backdropFilter: 'blur(25px)', borderRadius: '28px', padding: '40px 36px', boxShadow: '0 25px 60px -15px rgba(219, 39, 119, 0.08)', border: '1px solid rgba(255, 255, 255, 0.6)', boxSizing: 'border-box' as const },
  header: { textAlign: 'center' as const, marginBottom: '28px' },
  iconCircle: { width: '54px', height: '54px', borderRadius: '50%', backgroundColor: '#fff1f2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px auto' },
  title: { fontSize: '1.65rem', fontWeight: 700, color: '#111827', margin: '0 0 6px 0' },
  subtitle: { fontSize: '0.875rem', color: '#6b7280', margin: 0 },
  errorBox: { backgroundColor: '#fef2f2', color: '#ef4444', padding: '12px 16px', borderRadius: '12px', marginBottom: '20px', fontSize: '0.875rem' },
  successBox: { backgroundColor: '#f0fdf4', color: '#16a34a', padding: '12px 16px', borderRadius: '12px', marginBottom: '20px', fontSize: '0.875rem', border: '1px solid #bbf7d0' },
  form: { display: 'flex', flexDirection: 'column' as const, gap: '18px' },
  inputGroup: { display: 'flex', flexDirection: 'column' as const, gap: '6px' },
  label: { fontSize: '0.85rem', fontWeight: 500, color: '#4b5563' },
  input: { width: '100%', padding: '12px 16px', border: '1px solid #e5e7eb', borderRadius: '12px', fontSize: '0.95rem', backgroundColor: '#f4f6f9', outline: 'none', transition: 'all 0.2s' },
  button: { width: '100%', padding: '14px', backgroundColor: '#ff758f', color: '#ffffff', border: 'none', borderRadius: '12px', fontSize: '0.975rem', fontWeight: 600, cursor: 'pointer', boxShadow: '0 10px 25px -6px rgba(255, 117, 143, 0.4)', transition: 'all 0.2s' },
  footerText: { textAlign: 'center' as const, fontSize: '0.875rem', marginTop: '14px' },
  link: { color: '#ff758f', textDecoration: 'none', fontWeight: 600 }
};
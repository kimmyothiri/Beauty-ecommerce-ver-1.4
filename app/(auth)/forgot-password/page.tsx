  'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await fetch('http://localhost:5000/api/customer/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await res.json();

      if (!res.ok) {
        // ❌ API က အဆင်မပြေလို့ (ဥပမာ- 404/400) Message ပို့ရင် ၎င်း Message ကို ပြပေးမယ်
        throw new Error(data.message || 'Something went wrong.');
      }

      // ✅ API က success: true ပြန်ပေးတဲ့အတွက် ၎င်းရဲ့ message ("This email is registered and valid for login!") ကို ယူပြမယ်
      setMessage(data.message || 'A password reset link has been processed!');
      
    } catch (err: any) {
      setError(err.message || 'Connection failed.');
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
        input:focus {
          border-color: #ff758f !important;
          background-color: #ffffff !important;
          box-shadow: 0 0 0 4px rgba(255, 117, 143, 0.15) !important;
        }
      `}} />

      <div style={styles.card}>
        <div style={styles.header}>
          <h1 style={styles.title}>Forgot Password</h1>
          <p style={styles.subtitle}>Enter your email to reset your password</p>
        </div>

        {message && <div style={styles.successBox}>✅ {message}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={styles.input}
              placeholder="you@example.com"
              required
            />
          </div>

          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>

          <p style={styles.footerText}>
            <Link href="/login" style={styles.link}>Back to Sign In</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

const styles = {
  container: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundImage: 'linear-gradient(-45deg, #fff5f5, #fffbeb, #faf5ff, #fff1f2)', backgroundSize: '400% 400%', animation: 'liquidBg 12s ease infinite', fontFamily: '-apple-system, sans-serif' },
  card: { maxWidth: '420px', width: '100%', backgroundColor: 'rgba(255, 255, 255, 0.82)', backdropFilter: 'blur(25px)', borderRadius: '28px', padding: '40px 36px', boxShadow: '0 25px 60px -15px rgba(219, 39, 119, 0.08)', border: '1px solid rgba(255, 255, 255, 0.6)' },
  header: { textAlign: 'center' as const, marginBottom: '28px' },
  title: { fontSize: '1.65rem', fontWeight: 700, color: '#111827', margin: '0 0 6px 0' },
  subtitle: { fontSize: '0.875rem', color: '#6b7280', margin: 0 },
  successBox: { backgroundColor: '#f0fdf4', color: '#16a34a', padding: '12px 16px', borderRadius: '12px', marginBottom: '20px', fontSize: '0.875rem', border: '1px solid #bbf7d0' },
  form: { display: 'flex', flexDirection: 'column' as const, gap: '18px' },
  inputGroup: { display: 'flex', flexDirection: 'column' as const, gap: '6px' },
  label: { fontSize: '0.85rem', fontWeight: 500, color: '#4b5563' },
  input: { width: '100%', padding: '12px 16px', border: '1px solid #e5e7eb', borderRadius: '12px', fontSize: '0.95rem', backgroundColor: '#f4f6f9', outline: 'none' },
  button: { width: '100%', padding: '14px', backgroundColor: '#ff758f', color: '#ffffff', border: 'none', borderRadius: '12px', fontSize: '0.975rem', fontWeight: 600, cursor: 'pointer', boxShadow: '0 10px 25px -6px rgba(255, 117, 143, 0.4)' },
  footerText: { textAlign: 'center' as const, fontSize: '0.875rem', marginTop: '10px' },
  link: { color: '#ff758f', textDecoration: 'none', fontWeight: 600 }
};
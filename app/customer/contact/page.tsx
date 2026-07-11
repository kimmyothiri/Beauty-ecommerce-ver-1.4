'use client';

import { useState } from 'react';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name && form.email && form.message) {
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setForm({ name: '', email: '', message: '' });
      }, 3000);
    }
  };

  return (
    <div style={{ backgroundColor: '#faf6f3', minHeight: '100vh', padding: '60px 20px', color: '#495057' }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        
        {/* Top Header */}
        <div style={{ textAlign: 'center', marginBottom: '50px' }}>
          <h1 style={{ fontSize: '2.5rem', color: '#333', fontWeight: '300' }}>Get in Touch ✉️</h1>
          <p style={{ color: '#777', marginTop: '10px' }}>Have questions? We would love to hear from you.</p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '40px',
          alignItems: 'start'
        }}>
          
          {/* LEFT SIDE: CONTACT CARDS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '15px', boxShadow: '0 4px 15px rgba(204,163,142,0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <span style={{ fontSize: '24px', backgroundColor: '#fbf6f3', padding: '10px', borderRadius: '50%' }}>📍</span>
                <div>
                  <h4 style={{ margin: 0, fontSize: '16px', color: '#333' }}>Our Showroom</h4>
                  <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#666' }}>123 Elegance Blvd, Yangon, Myanmar</p>
                </div>
              </div>
            </div>

            <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '15px', boxShadow: '0 4px 15px rgba(204,163,142,0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <span style={{ fontSize: '24px', backgroundColor: '#fbf6f3', padding: '10px', borderRadius: '50%' }}>📞</span>
                <div>
                  <h4 style={{ margin: 0, fontSize: '16px', color: '#333' }}>Call details</h4>
                  <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#666' }}>+95 9 772654376</p>
                </div>
              </div>
            </div>

            <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '15px', boxShadow: '0 4px 15px rgba(204,163,142,0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <span style={{ fontSize: '24px', backgroundColor: '#fbf6f3', padding: '10px', borderRadius: '50%' }}>⏰</span>
                <div>
                  <h4 style={{ margin: 0, fontSize: '16px', color: '#333' }}>Business Hours</h4>
                  <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#666' }}>Mon - Sat: 9:00 AM - 6:00 PM</p>
                </div>
              </div>
            </div>

          </div>

          {/* RIGHT SIDE: MESSAGE FORM Container */}
          <div style={{
            backgroundColor: '#fff',
            padding: '35px',
            borderRadius: '15px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            border: '1px solid #f1ece8'
          }}>
            <h3 style={{ marginTop: 0, marginBottom: '20px', fontWeight: '400', fontSize: '20px' }}>Send a Message</h3>
            
            {submitted ? (
              <div style={{
                backgroundColor: '#e8f5e9',
                color: '#155724',
                padding: '15px',
                borderRadius: '8px',
                fontSize: '14px',
                textAlign: 'center'
              }}>
                🎉 Message Sent! We will get back to you shortly.
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500' }}>Your Name</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '14px' }}
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500' }}>Email Address</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '14px' }}
                    placeholder="john@example.com"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500' }}>Message</label>
                  <textarea
                    required
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '14px', resize: 'none' }}
                    placeholder="Write your note here..."
                  />
                </div>

                <button
                  type="submit"
                  style={{
                    backgroundColor: '#cca38e',
                    color: 'white',
                    border: 'none',
                    padding: '14px',
                    borderRadius: '8px',
                    fontSize: '14px',
                    fontWeight: 'bold',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    cursor: 'pointer',
                    boxShadow: '0 4px 10px rgba(204,163,142,0.2)',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#bc937e'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#cca38e'}
                  onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.98)'}
                  onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                  Send Message
                </button>
              </form>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
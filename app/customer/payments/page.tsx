'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { formatPrice } from '@/utils/currency';

interface Payment {
    payment_id: number;
    order_id: number;
    amount: number;
    payment_method: string;
    payment_status: string;
    payment_date: string;
    transaction_id: string;
    order_status: string;
    total_amount: number;
}

export default function CustomerPaymentsPage() {
    const router = useRouter();
    const [payments, setPayments] = useState<Payment[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('customerToken');
        if (!token) {
            router.push('/customer/login');
            return;
        }

        fetch('http://localhost:5000/api/customer/payments', {
            headers: { 'Authorization': `Bearer ${token}` }
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) setPayments(data.payments);
        })
        .catch(err => console.error('Error fetching payments:', err))
        .finally(() => setLoading(false));
    }, []);

    const getStatusBadge = (status: string) => {
        const config = {
            completed: { bg: '#d4edda', color: '#155724', label: '✅ Paid' },
            pending: { bg: '#fff3cd', color: '#856404', label: '⏳ Pending' },
            failed: { bg: '#f8d7da', color: '#721c24', label: '❌ Failed' },
            refunded: { bg: '#cce5ff', color: '#004085', label: '↩️ Refunded' }
        };
        const style = config[status as keyof typeof config] || config.pending;
        return (
            <span style={{
                padding: '4px 12px',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: '500',
                backgroundColor: style.bg,
                color: style.color
            }}>
                {style.label}
            </span>
        );
    };

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '50px' }}>Loading payment history...</div>;
    }

    return (
        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '40px 20px' }}>
            <h1 style={{ fontSize: '28px', marginBottom: '10px', color: '#333' }}>💳 Payment History</h1>
            <p style={{ color: '#666', marginBottom: '30px' }}>View all your payment transactions</p>

            {payments.length === 0 ? (
                <div style={{
                    textAlign: 'center',
                    padding: '60px',
                    backgroundColor: 'white',
                    borderRadius: '15px',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
                }}>
                    <div style={{ fontSize: '64px', marginBottom: '20px' }}>💳</div>
                    <h2>No payment history</h2>
                    <p style={{ color: '#666', marginBottom: '20px' }}>You haven't made any payments yet.</p>
                    <Link href="/customer/products" style={{
                        display: 'inline-block',
                        padding: '12px 30px',
                        background: 'linear-gradient(135deg, #ff6b8b 0%, #ff8fab 100%)',
                        color: 'white',
                        textDecoration: 'none',
                        borderRadius: '25px'
                    }}>
                        Start Shopping
                    </Link>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {payments.map((payment) => (
                        <div
                            key={payment.payment_id}
                            style={{
                                backgroundColor: 'white',
                                borderRadius: '12px',
                                padding: '20px',
                                boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
                            }}
                        >
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '10px'
                            }}>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <span style={{ fontWeight: 'bold', fontSize: '16px' }}>
                                            Order #{payment.order_id}
                                        </span>
                                        {getStatusBadge(payment.payment_status)}
                                    </div>
                                    <div style={{ fontSize: '13px', color: '#666', marginTop: '4px' }}>
                                        {new Date(payment.payment_date).toLocaleDateString('en-US', {
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        })}
                                    </div>
                                    <div style={{ fontSize: '13px', color: '#666' }}>
                                        Method: {payment.payment_method}
                                    </div>
                                    {payment.transaction_id && (
                                        <div style={{ fontSize: '12px', color: '#999' }}>
                                            Transaction: {payment.transaction_id}
                                        </div>
                                    )}
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#ff6b8b' }}>
                                        {formatPrice(payment.amount)}
                                    </div>
                                    <Link href={`/customer/order-confirmation/${payment.order_id}`} style={{
                                        fontSize: '13px',
                                        color: '#3498db',
                                        textDecoration: 'none'
                                    }}>
                                        View Order →
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
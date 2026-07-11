// app/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    const redirectTimeout = setTimeout(() => {
      router.push('/customer');
    }, 5000);

    return () => {
      clearInterval(timer);
      clearTimeout(redirectTimeout);
    };
  }, [router]);

  return (
    <div 
      suppressHydrationWarning  // ✅ This fixes it
      className="min-h-screen bg-[#fdfbfd] flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans select-none"
    >
      {/* ... rest of your existing code unchanged ... */}
    </div>
  );
}
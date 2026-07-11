// src/components/customer/MobileNav.jsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FiHome, FiHeart, FiShoppingBag, FiUser } from 'react-icons/fi';
import { useCart } from '@/hooks/useCart';

export default function MobileNav() {
  const pathname = usePathname();
  const { totalItems } = useCart();

  const navItems = [
    { name: 'Home', icon: FiHome, path: '/customer' },
    { name: 'Wishlist', icon: FiHeart, path: '/customer/wishlist' },
    { name: 'Cart', icon: FiShoppingBag, path: '/customer/cart', badge: totalItems },
    { name: 'Profile', icon: FiUser, path: '/customer/profile' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t md:hidden">
      <div className="flex items-center justify-around h-16">
        {navItems.map((item) => {
          const isActive = pathname === item.path;
          const Icon = item.icon;
          
          return (
            <Link
              key={item.name}
              href={item.path}
              className={`
                relative flex flex-col items-center justify-center flex-1 h-full
                ${isActive ? 'text-pink-500' : 'text-gray-400'}
                transition-colors
              `}
            >
              <div className="relative">
                <Icon className="text-2xl" />
                {item.badge > 0 && (
                  <span className="absolute -top-1 -right-2 bg-pink-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </div>
              <span className="text-xs mt-0.5">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
// components/customer/Footer.tsx
'use client';

import Link from 'next/link';
import { FiMail, FiPhone, FiMapPin, FiInstagram, FiTwitter, FiFacebook } from 'react-icons/fi'; 
import { LuSparkles } from 'react-icons/lu'; 

export default function Footer() {
  return (
    // Updated background to Option Warm Cream Linen (#f3e7de) to balance the #fdf6f0 page tone perfectly
    <footer className="w-full bg-[#f3e7de] border-t border-[#b5836a]/20 text-neutral-700 font-sans mt-auto relative overflow-hidden">
      {/* Soft overlay glow matching the premium warm skin aesthetic */}
      <div className="absolute -top-24 -right-24 w-48 h-48 rounded-full bg-white/30 blur-3xl pointer-events-none" />

      <div className="container mx-auto px-6 pt-12 pb-6 max-w-7xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-8 border-b border-[#b5836a]/20">
          
          {/* Column 1: Brand Identifier */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-[#cda38b] to-[#b5836a] rounded-xl flex items-center justify-center text-white font-extrabold text-sm shadow-sm">
                BG
              </div>
              <span className="text-xl font-serif tracking-tight text-neutral-900 flex items-center gap-1">
                Beauty<span className="text-[#b5836a] font-light italic">Glow</span>
                <LuSparkles size={14} className="text-[#b5836a] animate-pulse" />
              </span>
            </div>
            <p className="text-xs text-neutral-600 max-w-xs leading-relaxed font-light">
              Elevate your natural beauty with premium, custom-tailored skincare routines designed safely for your unique skin profile.
            </p>
            {/* Social Media Links */}
            <div className="flex items-center gap-3 pt-2">
              <a href="#" className="w-8 h-8 rounded-lg bg-white/60 flex items-center justify-center text-neutral-700 hover:text-white hover:bg-[#b5836a] transition-all duration-200 shadow-2xs border border-[#b5836a]/10">
                <FiInstagram size={15} />
              </a>
              <a href="#" className="w-8 h-8 rounded-lg bg-white/60 flex items-center justify-center text-neutral-700 hover:text-white hover:bg-[#b5836a] transition-all duration-200 shadow-2xs border border-[#b5836a]/10">
                <FiFacebook size={15} />
              </a>
              <a href="#" className="w-8 h-8 rounded-lg bg-white/60 flex items-center justify-center text-neutral-700 hover:text-white hover:bg-[#b5836a] transition-all duration-200 shadow-2xs border border-[#b5836a]/10">
                <FiTwitter size={15} />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Navigation */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-neutral-900 mb-4 flex items-center gap-2">
              <span className="w-1 h-3 bg-[#b5836a] inline-block"></span>
              Shop & Explore
            </h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs font-medium text-neutral-600">
              <Link href="/customer/products" className="hover:text-[#b5836a] transition duration-200">All Skincare</Link>
              <Link href="/customer/routine" className="hover:text-[#b5836a] transition duration-200">Routine Builder</Link>
              <Link href="/customer/categories" className="hover:text-[#b5836a] transition duration-200">Categories</Link>
              <Link href="/customer/deals" className="hover:text-[#b5836a] transition duration-200">Offers</Link>
              <Link href="/customer/about" className="hover:text-[#b5836a] transition duration-200">Our Philosophy</Link>
              <Link href="/customer/profile" className="hover:text-[#b5836a] transition duration-200">My Skin Profile</Link>
            </div>
          </div>

          {/* Column 3: Contact & Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-neutral-900 mb-4 flex items-center gap-2">
              <span className="w-1 h-3 bg-[#b5836a] inline-block"></span>
              Customer Care
            </h4>
            <div className="space-y-2.5 text-xs text-neutral-600 font-medium">
              <div className="flex items-center gap-2.5">
                <FiMail className="text-[#b5836a] shrink-0" size={14} />
                <span>support@beautyglow.com</span>
              </div>
              <div className="flex items-center gap-2.5">
                <FiPhone className="text-[#b5836a] shrink-0" size={14} />
                <span>+95 9 123 456 789</span>
              </div>
              <div className="flex items-center gap-2.5">
                <FiMapPin className="text-[#b5836a] shrink-0" size={14} />
                <span>Naypyidaw, Myanmar</span>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Rights Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 text-[11px] text-neutral-500 font-medium">
          <p>&copy; {new Date().getFullYear()} BeautyGlow. All rights reserved.</p>
          <div className="flex gap-4">
            <a href="#" className="hover:text-neutral-900 transition">Privacy Policy</a>
            <a href="#" className="hover:text-neutral-900 transition">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
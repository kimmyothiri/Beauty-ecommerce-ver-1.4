'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FiChevronLeft, FiChevronRight, FiTag, FiClock } from 'react-icons/fi';

interface Deal {
  id: string;
  promo_code: string;
  discount_percentage: number;
  start_date: string;
  end_date: string;
  description?: string;
  product_id?: string;
  product_name?: string;
  image_url?: string;
}

export default function DealsCarousel() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDeals() {
      try {
        // Try to fetch from your backend
        const response = await fetch('http://localhost:5000/api/customer/deals?limit=3');
        if (response.ok) {
          const result = await response.json();
          const dealsData = result.data || result;
          setDeals(dealsData);
        } else {
          // Fallback deals if API fails
          setDeals([
            {
              id: 'd1',
              promo_code: 'SUMMER20',
              discount_percentage: 20,
              start_date: '2026-06-01',
              end_date: '2026-08-31',
              description: 'Summer Special - 20% off all skincare products',
            },
            {
              id: 'd2',
              promo_code: 'GLOW15',
              discount_percentage: 15,
              start_date: '2026-07-01',
              end_date: '2026-07-31',
              description: 'Glow up with 15% off makeup collection',
            },
            {
              id: 'd3',
              promo_code: 'FIRST10',
              discount_percentage: 10,
              start_date: '2026-07-01',
              end_date: '2026-12-31',
              description: 'New customer? Get 10% off your first order',
            },
          ]);
        }
      } catch (error) {
        console.error('Error fetching deals:', error);
        // Use fallback deals
        setDeals([
          {
            id: 'd1',
            promo_code: 'SUMMER20',
            discount_percentage: 20,
            start_date: '2026-06-01',
            end_date: '2026-08-31',
            description: 'Summer Special - 20% off all skincare products',
          },
          {
            id: 'd2',
            promo_code: 'GLOW15',
            discount_percentage: 15,
            start_date: '2026-07-01',
            end_date: '2026-07-31',
            description: 'Glow up with 15% off makeup collection',
          },
          {
            id: 'd3',
            promo_code: 'FIRST10',
            discount_percentage: 10,
            start_date: '2026-07-01',
            end_date: '2026-12-31',
            description: 'New customer? Get 10% off your first order',
          },
        ]);
      } finally {
        setLoading(false);
      }
    }

    fetchDeals();
  }, []);

  // Auto-play carousel
  useEffect(() => {
    if (deals.length <= 1) return;
    
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % deals.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [deals.length]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + deals.length) % deals.length);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % deals.length);
  };

  if (loading) {
    return (
      <div className="w-full h-[200px] md:h-[240px] bg-white rounded-2xl flex items-center justify-center border border-neutral-200/60">
        <div className="animate-pulse flex flex-col items-center space-y-3">
          <div className="h-12 w-12 bg-gray-200 rounded-full"></div>
          <div className="space-y-2">
            <div className="h-4 w-48 bg-gray-200 rounded"></div>
            <div className="h-3 w-32 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (deals.length === 0) {
    return null;
  }

  return (
    <div className="relative w-full bg-gradient-to-r from-[#f5ede7] to-[#fdf6f0] rounded-2xl overflow-hidden shadow-sm border border-neutral-200/60">
      {/* Carousel Track */}
      <div className="relative h-[200px] md:h-[240px] overflow-hidden">
        <div 
          className="flex transition-transform duration-500 ease-in-out h-full"
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {deals.map((deal) => (
            <div 
              key={deal.id} 
              className="min-w-full h-full flex items-center px-6 md:px-10"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <div className="bg-[#b5836a]/10 p-1.5 rounded-full">
                    <FiTag className="text-[#b5836a]" size={18} />
                  </div>
                  <span className="text-xs font-semibold text-[#b5836a] uppercase tracking-wider">
                    Hot Deal
                  </span>
                </div>
                
                <h3 className="text-2xl md:text-3xl font-serif font-light text-neutral-900">
                  {deal.discount_percentage}% OFF
                </h3>
                
                <p className="text-sm text-neutral-600 mt-1 font-light">
                  {deal.description || `Use code: ${deal.promo_code}`}
                </p>
                
                <div className="flex flex-wrap items-center gap-3 mt-3">
                  <div className="bg-white/80 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-neutral-200">
                    <span className="text-sm font-mono font-semibold text-neutral-800">
                      {deal.promo_code}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                    <FiClock size={12} />
                    <span>
                      Valid until {new Date(deal.end_date).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric', 
                        year: 'numeric' 
                      })}
                    </span>
                  </div>
                </div>
                
                <Link 
                  href={`/customer/products?promo=${deal.promo_code}`}
                  className="inline-block mt-4 text-sm text-[#b5836a] font-medium hover:underline transition-all"
                >
                  Shop Now &rarr;
                </Link>
              </div>
              
              {/* Decorative element */}
              <div className="hidden md:block w-1/3 h-full relative">
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-48 h-48 bg-[#cda38b]/10 rounded-full blur-2xl"></div>
                <div className="absolute right-8 top-1/2 -translate-y-1/2 text-8xl opacity-10 font-serif font-bold">
                  {deal.discount_percentage}%
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Arrows */}
        {deals.length > 1 && (
          <>
            <button
              onClick={goToPrevious}
              className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-2 shadow-md transition-all z-10 border border-neutral-200 hover:shadow-lg"
              aria-label="Previous deal"
            >
              <FiChevronLeft size={18} className="text-neutral-700" />
            </button>
            <button
              onClick={goToNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-2 shadow-md transition-all z-10 border border-neutral-200 hover:shadow-lg"
              aria-label="Next deal"
            >
              <FiChevronRight size={18} className="text-neutral-700" />
            </button>
          </>
        )}
      </div>

      {/* Dots Indicator */}
      {deals.length > 1 && (
        <div className="flex justify-center gap-2 pb-4 pt-1">
          {deals.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                index === currentIndex 
                  ? 'w-8 bg-[#b5836a]' 
                  : 'w-1.5 bg-neutral-300 hover:bg-neutral-400'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
import '../index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import React, { StrictMode, useState, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { Icon } from '../home/components/Icons';
import { FaChevronLeft, FaChevronRight, FaChevronRight as FaArrowRight } from 'react-icons/fa6';
import { FiTriangle } from 'react-icons/fi';

type ProductData = {
  id: string;
  logo: string;
  title: string;
  description: string;
  upvotes: number;
  genre?: string;
  tags?: string[];
};

// Static date picker data for preview
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const generatePreviewDays = () => {
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Simulate a post created 10 days ago for preview purposes
  const simulatedPostDate = new Date(today);
  simulatedPostDate.setDate(simulatedPostDate.getDate() - 10);

  // Generate 30 past days and 10 future days (matching home WeekPicker)
  for (let i = -30; i <= 10; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);
    days.push({
      day: date.getDate(),
      month: MONTHS[date.getMonth()],
      isToday: i === 0,
      isFuture: i > 0,
      isBeforePost: date < simulatedPostDate,
      isFirstOfMonth: date.getDate() === 1 || i === -30,
    });
  }
  return days;
};

// Static Header for splash (non-interactive)
const StaticHeader = () => (
  <header className="px-2 sm:px-4 py-0.5 sticky top-0 z-40 bg-bg-primary border-b border-gray-200 flex items-center justify-between gap-2">
    <img src="icon.svg" alt="Logo" className="w-4 text-accent h-4" />
    <div className="flex gap-1 sm:gap-2 items-center justify-center">
      <span className="px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg text-text-secondary">
        Explore
      </span>
      <span className="px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg relative">
        Launch
        <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-12 h-0.5 bg-black rounded-full" />
      </span>

      <span className="px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg text-text-secondary">
        Submit
      </span>
    </div>
    <div className="flex items-center gap-1 sm:gap-2">
      <div className="rounded-full bg-bg-secondary border border-border-secondary w-6 h-6" />
    </div>
  </header>
);

// Static ProductCard for splash (non-interactive, minimal)
const StaticProductCard = ({ product }: { product: ProductData }) => (
  <div className="flex flex-row gap-2 sm:gap-4 justify-between border-b border-border-secondary p-1.5 sm:p-2">
    <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
      <img
        src={product.logo}
        alt={product.title}
        className="w-10 h-10 sm:w-14 sm:h-14 rounded-lg object-cover bg-bg-tertiary flex-shrink-0"
      />
      <div className="min-w-0 flex-1">
        <h3 className="text-sm sm:text-base font-bold truncate">{product.title}</h3>
        <p className="text-xs text-text-tertiary line-clamp-1">{product.description}</p>
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mt-1 sm:mt-1.5">
          {product.genre && (
            <span className="text-[10px] px-1.5 py-0.5 bg-bg-tertiary text-text-secondary rounded-full flex items-center gap-0.5">
              <Icon name="view-grid" variant="outline" className="w-2.5 h-2.5" />
              {product.genre}
            </span>
          )}
          {product.tags?.slice(0, 1).map((tag) => (
            <span key={tag} className="text-[10px] text-text-tertiary">
              #{tag}
            </span>
          ))}
        </div>
      </div>
    </div>
    <div className="flex items-center min-w-[48px] max-w-[48px] rounded-lg p-1.5 sm:p-2 flex-col justify-center gap-1 sm:gap-2 bg-bg-secondary">
      <FiTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-text-tertiary" />
      <span className="text-xs sm:text-sm text-text-tertiary">{product.upvotes}</span>
    </div>
  </div>
);

// Static WeekPicker for splash (non-interactive)
const StaticWeekPicker = () => {
  const days = useMemo(() => generatePreviewDays(), []);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  // Scroll to center the current date on mount
  useEffect(() => {
    if (scrollRef.current) {
      const container = scrollRef.current;
      const todayElement = container.querySelector('[data-today="true"]');
      if (todayElement) {
        todayElement.scrollIntoView({
          behavior: 'instant',
          block: 'nearest',
          inline: 'center',
        });
      }
    }
  }, []);

  return (
    <div className="flex flex-col gap-1 px-2 sm:px-3 pt-3 border-b border-border-secondary">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 border-b border-b-gray-200 px-2">
        <div className="flex items-center justify-start gap-2">
          <span className="text-lg font-bold text-text-secondary">Launching Today</span>
          <div className="text-xs text-text-primary text-left sm:text-right">
            Voting <span className="font-medium text-text-secondary">ends in 5h 34m</span>
          </div>
        </div>
        <div className="flex items-center gap-3 w-fit text-xs sm:text-sm">
          <span className="border-b-2 border-text-primary text-text-primary font-medium py-1">
            Daily
          </span>
          <span className="text-text-secondary py-1">Weekly</span>
          <span className="text-text-secondary py-1">Monthly</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="p-2 rounded-full flex-shrink-0">
          <FaChevronLeft className="w-3 h-3 text-text-tertiary" />
        </div>
        <div
          ref={scrollRef}
          className="flex gap-2 overflow-x-auto scrollbar-hide flex-1"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          <div className="flex items-center gap-1 flex-shrink-0">
            {days.map((day, index) => {
              const isDisabled = day.isFuture || day.isBeforePost;
              return (
                <div key={index} className="flex items-center gap-1">
                  {day.isFirstOfMonth && (
                    <div
                      className={`flex items-center px-2 py-1 font-medium text-sm ${day.isBeforePost ? 'text-text-muted' : 'text-text-primary'}`}
                    >
                      {day.month}
                    </div>
                  )}
                  <div className="flex flex-col items-center justify-start">
                    <div
                      data-today={day.isToday}
                      className={`flex flex-col items-center justify-center w-6 h-6 rounded-lg ${
                        isDisabled
                          ? 'opacity-50 text-text-muted'
                          : day.isToday
                            ? 'bg-accent/30 text-accent font-medium'
                            : 'text-text-primary'
                      }`}
                    >
                      <span className="text-sm font-medium">{day.day}</span>
                    </div>
                    <span
                      className={`w-6 h-0.5 ${day.isToday ? 'bg-text-primary' : 'bg-transparent'} rounded-full mt-0.5`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="p-2 rounded-full flex-shrink-0">
          <FaChevronRight className="w-3 h-3 text-text-tertiary" />
        </div>
      </div>
    </div>
  );
};

// Skeleton for product cards
const ProductCardSkeleton = () => (
  <div className="flex flex-row gap-2 sm:gap-4 justify-between border-b border-border-secondary p-1.5 sm:p-2">
    <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
      <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-lg bg-bg-tertiary animate-pulse flex-shrink-0" />
      <div className="min-w-0 flex-1 flex flex-col gap-1.5">
        <div className="h-4 sm:h-5 w-3/4 bg-bg-tertiary rounded animate-pulse" />
        <div className="h-3 w-full bg-bg-tertiary rounded animate-pulse" />
        <div className="flex items-center gap-1 sm:gap-1.5 mt-0.5">
          <div className="h-4 w-16 bg-bg-tertiary rounded-full animate-pulse" />
        </div>
      </div>
    </div>
    <div className="min-w-[48px] max-w-[48px] h-14 sm:h-16 rounded-lg bg-bg-tertiary animate-pulse" />
  </div>
);

export const Splash = () => {
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalLaunches, setTotalLaunches] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const subreddit = context.subredditName;
        if (!subreddit) {
          setLoading(false);
          return;
        }

        // Use fast splash endpoint - returns minimal data only
        const res = await fetch(`/api/splash?subreddit=${encodeURIComponent(subreddit)}`);

        if (res.ok) {
          const { products: data, total } = await res.json();
          setTotalLaunches(total);
          setProducts(data);
        }
      } catch (error) {
        console.error('Error fetching products:', error);
      } finally {
        setLoading(false);
      }
    };
    void fetchData();
  }, []);

  const handleStartVoting = (e: React.MouseEvent) => {
    void requestExpandedMode(e.nativeEvent, 'home');
  };

  const handleExplore = (e: React.MouseEvent) => {
    void requestExpandedMode(e.nativeEvent, 'explore');
  };

  return (
    <div className="flex relative flex-col min-h-screen bg-bg-primary">
      {/* Preview of Home layout (non-interactive) */}
      <div className="pointer-events-none select-none">
        {/* Static Header */}
        <StaticHeader />

        {/* Static WeekPicker */}
        <StaticWeekPicker />

        {/* Product Cards Preview */}
        <div className="flex relative flex-col justify-center items-center px-4 pt-2">
          <div className="flex gap-2 sm:gap-3 flex-col w-full max-w-4xl">
            {loading ? (
              <>
                <ProductCardSkeleton />
                <ProductCardSkeleton />
                <ProductCardSkeleton />
              </>
            ) : products.length === 0 ? (
              <>
                <ProductCardSkeleton />
                <ProductCardSkeleton />
                <ProductCardSkeleton />
              </>
            ) : (
              products.map((product) => <StaticProductCard key={product.id} product={product} />)
            )}
          </div>
        </div>
      </div>

      {/* Overlay with gradient and CTA */}
      <div
        className="absolute inset-0 flex flex-col justify-end items-center pointer-events-none"
        style={{
          background:
            'linear-gradient(to bottom, transparent 0%, transparent 10%, rgba(255,255,255,0.4) 30%, rgba(255,255,255,0.8) 50%, rgba(255,255,255,0.95) 70%, white 100%)',
        }}
      >
        <div className="flex flex-col items-center gap-4 pb-8 px-6 w-full max-w-md pointer-events-auto">
          {/* Count and Description */}
          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">
              {totalLaunches > 0 ? `${totalLaunches} new launches` : 'Discover new launches'}
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              View and support launches or explore by category
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col items-center gap-3 w-full">
            <button
              onClick={handleStartVoting}
              className="flex items-center justify-center gap-2 pl-1 px-4 bg-accent rounded-full shadow-lg font-semibold text-white cursor-pointer hover:shadow-xl transition-all hover:scale-105 max-w-xs"
            >
              <img
                src="icon.svg"
                alt=""
                className="w-8 h-8"
                style={{ filter: 'brightness(0) invert(1)' }}
              />
              <span className="py-2">START VOTING</span>
            </button>
            <button
              onClick={handleExplore}
              className="flex items-center justify-center gap-1 text-gray-600 hover:text-accent font-medium cursor-pointer transition-colors"
            >
              Explore by Category <FaArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);

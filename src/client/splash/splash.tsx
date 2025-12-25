import '../index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import React, { StrictMode, useState, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { Icon } from '../home/components/Icons';
import { FaChevronLeft, FaChevronRight, FaChevronRight as FaArrowRight } from 'react-icons/fa6';
import { FiTriangle } from 'react-icons/fi';
import { HiMenu } from 'react-icons/hi';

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
  <header className="px-3 py-0.5 sticky top-0 z-40 bg-bg-primary border-b border-gray-200 flex items-center justify-between gap-2">
    <svg
      width="24"
      height="24"
      viewBox="0 0 76 76"
      fill="currentColor"
      className="w-6 h-6 text-accent flex-shrink-0"
    >
      <path d="M38 76C59 76 76 59 76 38C76 17 59 0 38 0C17 0 0 17 0 38C0 59 17 76 38 76ZM17.5 40.5L36.398 15.801C37.1988 14.801 38.7964 14.801 39.5972 15.801L58.4952 40.5C58.9952 41.1016 58.9952 41.8984 58.6944 42.6016C58.3936 43.3008 57.6944 43.7032 56.8936 43.7032H46.8936L46.8975 59.0002C46.8975 60.1018 45.9991 61.0002 44.8975 61.0002H31.1005C29.9989 61.0002 29.1005 60.1018 29.1005 59.0002V43.6992H19.1005C18.2997 43.6992 17.6005 43.3008 17.2997 42.5976C16.9989 41.8984 16.9989 41.1015 17.4989 40.4999L17.5 40.5Z" />
    </svg>
    <div className="flex gap-1 sm:gap-2 items-center justify-center">
      <span className="px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg text-text-secondary">
        Explore
      </span>
      <span className="px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg relative">
        Launch
        <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-12 h-[3px] bg-black rounded-full" />
      </span>

      <span className="px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg text-text-secondary">
        Submit
      </span>
    </div>
    <div className="flex items-center gap-1 sm:gap-2">
      <HiMenu className="w-5 h-5 text-text-primary" />
    </div>
  </header>
);

// Static ProductCard for splash (non-interactive, minimal)
// Must match ProductCard in home/components/Product.tsx exactly
const StaticProductCard = ({ product }: { product: ProductData }) => (
  <div className="flex flex-row gap-2 sm:gap-4 justify-between border-b border-border-secondary px-3 p-2">
    <div className="flex items-start sm:items-center gap-2 sm:gap-4 flex-1 min-w-0">
      <img
        src={product.logo}
        alt={product.title}
        className="w-10 h-10 sm:w-14 sm:h-14 rounded-lg border border-border-secondary object-cover bg-bg-tertiary flex-shrink-0"
      />
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-bold truncate text-text-primary">{product.title}</h3>
        <p className="text-sm text-text-tertiary line-clamp-2 truncate">{product.description}</p>
        {/* Tags and Category - single line with overflow hidden */}
        <div className="flex items-center gap-1 sm:gap-1.5 mt-1 sm:mt-1.5 overflow-hidden">
          {product.genre && (
            <span className="py-0.5 text-xs flex items-center justify-center text-text-secondary gap-1 flex-shrink-0">
              <Icon name="view-grid" variant="outline" className="w-3 h-3" />
              <span className="truncate max-w-[80px]">{product.genre}</span>
            </span>
          )}
          {/* Show 1 tag on mobile */}
          {product.tags?.slice(0, 1).map((tag) => (
            <span
              key={tag}
              className="text-xs text-text-primary truncate max-w-[60px] flex-shrink-0"
            >
              #{tag}
            </span>
          ))}
          {/* Second tag only on desktop */}
          {product.tags && product.tags.length > 1 && (
            <span className="hidden sm:block text-xs text-text-primary truncate max-w-[60px] flex-shrink-0">
              #{product.tags[1]}
            </span>
          )}
          {/* +X count for remaining tags */}
          {product.tags && product.tags.length > 2 && (
            <span className="hidden sm:block text-xs text-text-tertiary flex-shrink-0">
              +{product.tags.length - 2}
            </span>
          )}
          {product.tags && product.tags.length > 1 && (
            <span className="sm:hidden text-xs text-text-tertiary flex-shrink-0">
              +{product.tags.length - 1}
            </span>
          )}
        </div>
      </div>
    </div>
    <div className="flex items-center min-w-[48px] border max-w-[48px] rounded-lg p-1.5 sm:p-2 flex-col justify-center gap-1 sm:gap-2 border-transparent bg-bg-secondary">
      <FiTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-text-tertiary" />
      <span className="text-xs sm:text-sm truncate text-text-tertiary">{product.upvotes}</span>
    </div>
  </div>
);

// Static WeekPicker for splash (non-interactive)
// Must match WeekPicker in home/components/WeekPicker.tsx exactly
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
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1 border-b border-border-secondary">
        {/* View Mode Selector */}
        <div className="flex flex-col sm:flex-row sm:items-start pt-1 sm:justify-between gap-1 border-b border-border-secondary px-5">
          <div className="flex items-center justify-start gap-2">
            <span className="text-base font-bold text-text-primary">Launching Today</span>
            <div className="text-xs text-text-secondary text-left sm:text-right">
              Voting ends in 5h 34m
            </div>
          </div>
          <div className="flex items-center gap-3 w-fit text-xs sm:text-sm">
            <span className="py-1 text-text-primary font-medium whitespace-nowrap flex-shrink-0 relative">
              Daily
              <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-10 h-[3px] bg-text-primary rounded-full" />
            </span>
            <span className="py-1 text-text-secondary whitespace-nowrap flex-shrink-0">Weekly</span>
            <span className="py-1 text-text-secondary whitespace-nowrap flex-shrink-0">
              Monthly
            </span>
          </div>
        </div>

        {/* Date Picker */}
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-full flex-shrink-0">
            <FaChevronLeft className="w-3 h-3 text-text-primary/20" />
          </div>
          <div
            ref={scrollRef}
            className="flex gap-2 overflow-x-auto px-2 scrollbar-hide scroll-smooth flex-1 snap-x snap-mandatory"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {(() => {
              // Group days by month for proper sticky behavior
              const monthGroups: { month: string; days: typeof days; isBeforePost: boolean }[] = [];
              let currentMonth: string | undefined = '';
              days.forEach((day) => {
                const monthName = day.month ?? '';
                if (monthName !== currentMonth) {
                  currentMonth = monthName;
                  monthGroups.push({ month: monthName, days: [], isBeforePost: day.isBeforePost });
                }
                monthGroups[monthGroups.length - 1]!.days.push(day);
              });

              return (
                <div className="flex items-center flex-shrink-0">
                  {monthGroups.map((group) => (
                    <div key={group.month} className="flex items-center">
                      {/* Sticky month label */}
                      <div
                        className={`sticky left-0 z-10 bg-bg-primary flex items-center pl-1 pr-2 py-1 font-bold text-sm ${group.isBeforePost ? 'text-text-muted' : 'text-text-primary'}`}
                      >
                        {group.month}
                      </div>
                      {/* Days in this month */}
                      <div className="flex items-center gap-1">
                        {group.days.map((day, index) => {
                          const isDisabled = day.isFuture || day.isBeforePost;
                          const isCurrent = day.isToday && !isDisabled;
                          return (
                            <div
                              key={`${day.month}-${day.day}-${index}`}
                              className="flex flex-col items-center justify-start snap-center"
                            >
                              <div
                                data-today={day.isToday}
                                className={`flex flex-col items-center justify-center w-6 h-6 rounded-lg ${
                                  isDisabled
                                    ? 'opacity-50 text-text-muted'
                                    : isCurrent
                                      ? 'bg-accent/30 text-accent font-medium'
                                      : 'text-text-tertiary opacity-70'
                                }`}
                              >
                                <span className="text-sm font-medium">{day.day}</span>
                              </div>
                              <span
                                className={`w-6 h-[3px] ${day.isToday ? 'bg-text-primary' : 'bg-transparent'} rounded-full mt-1`}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
          <div className="p-2 rounded-full flex-shrink-0">
            <FaChevronRight className="w-3 h-3 text-text-primary/20" />
          </div>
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
        <div className="h-3.5 w-full bg-bg-tertiary rounded animate-pulse" />
        <div className="flex items-center gap-1 sm:gap-1.5 mt-0.5">
          <div className="h-4 w-16 bg-bg-tertiary rounded-full animate-pulse" />
          <div className="h-4 w-12 bg-bg-tertiary rounded-full animate-pulse" />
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
    e.stopPropagation();
    void requestExpandedMode(e.nativeEvent, 'home');
  };

  const handleExplore = (e: React.MouseEvent) => {
    e.stopPropagation();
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
        <div className="flex relative flex-col justify-center items-center px-3">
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
              <div className="flex flex-col">
                {products.map((product) => (
                  <StaticProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Overlay with gradient and CTA */}
      <div
        onClick={handleStartVoting}
        className="absolute inset-0 flex flex-col justify-end items-center pointer-events-auto cursor-pointer"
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

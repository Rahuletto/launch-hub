import '../index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import React, { StrictMode, useState, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { Icon } from '../home/components/Icons';
import {
  FaChevronLeft,
  FaChevronRight,
  FaChevronRight as FaArrowRight,
} from 'react-icons/fa6';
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

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const generatePreviewDays = () => {
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const simulatedPostDate = new Date(today);
  simulatedPostDate.setDate(simulatedPostDate.getDate() - 10);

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

// Static Header - exact replica of home Header.tsx structure
const StaticHeader = () => (
  <header className="pr-3! px-5 max-sm:px-3 py-0.5 sticky top-0 z-50 bg-bg-primary border-b border-gray-200 flex items-center justify-between gap-2">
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
      <span className="text-text-secondary px-2 sm:px-3 py-1 text-sm font-semibold">
        Explore
      </span>
      <span className="text-text-primary px-2 sm:px-3 py-1 text-sm font-semibold relative">
        Launch
        <div className="absolute -bottom-1.5 left-1/2 transform -translate-x-1/2 w-12 h-[3px] bg-black rounded-full" />
      </span>
      <span className="text-text-secondary px-2 sm:px-3 py-1 text-sm font-semibold">
        Submit
      </span>
    </div>
    <div className="flex items-center gap-1 sm:gap-2">
      <div className="p-1.5">
        <HiMenu className="w-5 h-5 text-text-primary" />
      </div>
    </div>
  </header>
);

// Static ProductCard - exact replica of home Product.tsx structure
const StaticProductCard = ({ product }: { product: ProductData }) => (
  <div className="flex flex-row gap-2 mx-0.5 sm:mx-3 sm:gap-4 justify-between group hover:bg-bg-hover/20 border-b border-border-secondary p-2 cursor-pointer">
    <div className="flex items-start gap-2 sm:gap-4 flex-1 min-w-0">
      <img
        src={product.logo}
        alt={product.title}
        className="w-[4em] h-[4em] rounded-lg border border-border-secondary object-cover bg-bg-tertiary flex-shrink-0"
      />
      <div className="min-w-0 flex-1 flex flex-col gap-0.5">
        <h3 className="text-sm font-bold truncate group-hover:text-accent transition-colors">
          {product.title}
        </h3>
        <p className="text-sm text-text-tertiary sm:truncate max-sm:line-clamp-2 max-sm:whitespace-normal">
          {product.description}
        </p>
        <div className="flex items-center gap-1.5 overflow-hidden">
          {product.genre && (
            <span className="py-0.5 text-xs flex items-center justify-center text-text-muted gap-1 whitespace-nowrap">
              <Icon
                name="view-grid"
                variant="outline"
                className="w-2.5 h-2.5"
              />
              <span className="truncate max-w-[120px]">{product.genre}</span>
            </span>
          )}
          {product.tags?.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="text-xs text-text-muted transition-colors truncate max-w-[80px] flex-shrink-0"
            >
              #{tag}
            </span>
          ))}
          {product.tags?.slice(2, 4).map((tag) => (
            <span
              key={tag}
              className="hidden sm:block text-xs text-text-muted transition-colors truncate max-w-[80px] flex-shrink-0"
            >
              #{tag}
            </span>
          ))}
          {product.tags && product.tags.length > 4 && (
            <span className="hidden sm:block text-xs text-text-tertiary flex-shrink-0">
              +{product.tags.length - 4}
            </span>
          )}
          {product.tags && product.tags.length > 2 && (
            <span className="sm:hidden text-xs text-text-tertiary flex-shrink-0">
              +{product.tags.length - 2}
            </span>
          )}
        </div>
      </div>
    </div>
    <div className="flex items-center min-w-[48px] border max-w-[48px] rounded-lg p-1.5 sm:p-2 flex-col justify-center gap-1 sm:gap-2 border-transparent bg-bg-secondary">
      <FiTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-text-tertiary" />
      <span className="text-xs sm:text-sm truncate text-text-tertiary">
        {product.upvotes}
      </span>
    </div>
  </div>
);

// Static WeekPicker - exact replica of home WeekPicker.tsx structure
const StaticWeekPicker = () => {
  const days = useMemo(() => generatePreviewDays(), []);
  const scrollRef = React.useRef<HTMLDivElement>(null);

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
        <div className="flex flex-col sm:flex-row sm:items-start pt-1 sm:justify-between gap-1 border-b border-border-secondary px-5 max-sm:px-3">
          <div className="flex items-center justify-start gap-2">
            <span className="text-base font-bold text-text-primary">
              Launching Today
            </span>
            <div className="text-sm text-text-secondary text-left sm:text-right">
              Voting ends in 5h 34m
            </div>
          </div>
          {/* <div className="flex items-center gap-3 w-fit text-xs sm:text-sm">
            <span className="py-1 text-text-primary font-medium whitespace-nowrap flex-shrink-0 relative">
              Daily
              <div className="absolute -bottom-0.5 left-1/2 transform -translate-x-1/2 w-10 h-[3px] bg-text-primary rounded-full" />
            </span>
            <span className="py-1 text-text-secondary whitespace-nowrap flex-shrink-0 font-medium">
              Weekly
            </span>
            <span className="py-1 text-text-secondary whitespace-nowrap flex-shrink-0 font-medium">
              Monthly
            </span>
          </div> */}
        </div>

        {/* Date Picker */}
        <div className="flex items-center gap-0.5 px-3 h-[32px]">
          <div className="p-1.5 max-sm:p-0 rounded-full -mt-1.5 flex-shrink-0">
            <FaChevronLeft className="w-3 h-3 text-text-primary/20" />
          </div>
          <div
            ref={scrollRef}
            className="flex gap-2 overflow-x-auto scrollbar-hide scroll-smooth flex-1 snap-x snap-mandatory"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {(() => {
              const monthGroups: {
                month: string;
                days: typeof days;
                isBeforePost: boolean;
              }[] = [];
              let currentMonth = '';
              days.forEach((day) => {
                if (day.month !== currentMonth) {
                  currentMonth = day.month;
                  monthGroups.push({
                    month: day.month,
                    days: [],
                    isBeforePost: day.isBeforePost,
                  });
                }
                monthGroups[monthGroups.length - 1]!.days.push(day);
              });

              return (
                <div className="flex items-center flex-shrink-0">
                  {monthGroups.map((group) => (
                    <div key={group.month} className="flex items-center">
                      {/* Sticky month label */}
                      <div
                        className={`sticky left-0 z-10 -mt-2 bg-bg-primary flex items-center pl-1 pr-2 py-1 font-bold text-sm ${group.days.some((day) => day.isToday) ? 'text-text-primary' : 'text-text-muted'}`}
                      >
                        {group.month}
                      </div>
                      {/* Days in this month */}
                      <div className="flex items-center gap-1">
                        {group.days.map((day, index) => {
                          const isDisabled = day.isFuture || day.isBeforePost;
                          const isCurrent = day.isToday && !isDisabled;
                          const isSelected = day.isToday;
                          return (
                            <div
                              key={`${day.month}-${day.day}-${index}`}
                              className="flex flex-col items-center justify-start snap-center"
                            >
                              <div
                                data-today={day.isToday}
                                data-selected={isSelected}
                                className={`flex flex-col items-center justify-center w-6 h-6 rounded-lg transition-all duration-200 ${
                                  isDisabled
                                    ? 'opacity-50 cursor-not-allowed text-text-muted'
                                    : isCurrent
                                      ? 'bg-accent/30 text-accent font-medium'
                                      : 'text-text-tertiary opacity-70'
                                }`}
                              >
                                <span
                                  className={`text-sm ${isDisabled ? 'text-text-muted' : isCurrent ? 'text-accent font-medium' : isSelected ? 'text-text-primary font-bold' : 'text-text-primary'}`}
                                >
                                  {day.day}
                                </span>
                              </div>
                              <span
                                className={`w-6 h-[3px] ${isSelected ? 'bg-text-primary' : 'bg-transparent'} rounded-full mt-1`}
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
          <div className="p-1.5 max-sm:p-0 rounded-full -mt-1.5 flex-shrink-0">
            <FaChevronRight className="w-3 h-3 text-text-primary/20" />
          </div>
        </div>
      </div>
    </div>
  );
};

// Skeleton - exact replica of home ProductCardSkeleton.tsx
const Skeleton = ({ className = '' }: { className?: string }) => (
  <div className={`animate-pulse bg-bg-tertiary rounded ${className}`} />
);

const ProductCardSkeleton = () => (
  <div className="flex flex-row gap-2 sm:gap-4 justify-between border-b border-border-secondary p-1.5 sm:p-2">
    <div className="flex items-start gap-2 sm:gap-4 flex-1 min-w-0">
      <Skeleton className="w-[4em] h-[4em] sm:w-14 sm:h-14 rounded-lg flex-shrink-0" />
      <div className="min-w-0 flex-1 flex flex-col gap-1.5">
        <Skeleton className="h-4 sm:h-5 w-3/4 rounded" />
        <Skeleton className="h-3 w-full rounded" />
        <div className="flex items-center gap-1 sm:gap-1.5 mt-0.5">
          <Skeleton className="h-4 w-16 rounded-full" />
          <Skeleton className="h-4 w-12 rounded-full" />
        </div>
      </div>
    </div>
    <Skeleton className="min-w-[48px] max-w-[48px] h-14 sm:h-16 rounded-lg" />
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

        const res = await fetch(
          `/api/splash?subreddit=${encodeURIComponent(subreddit)}`
        );

        if (res.ok) {
          const { products: data, total } = await res.json();
          setTotalLaunches(total);
          setProducts(data);
        }
      } catch (error) {
        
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
    <div className="flex relative flex-col h-screen overflow-hidden bg-bg-primary">
      {/* Preview of Home layout (non-interactive) - exact replica of home page structure */}
      <div className="pointer-events-none select-none">
        {/* Header */}
        <StaticHeader />

        {/* Main content - matching Home.tsx structure */}
        <main className="min-h-screen max-w-5xl mx-auto">
          {/* WeekPicker */}
          <StaticWeekPicker />

          {/* Product Cards - matching Home.tsx structure */}
          <div className="flex relative flex-col justify-center items-center">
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
        </main>
      </div>

      {/* Overlay with gradient and CTA */}
      <div
        onClick={handleStartVoting}
        className="absolute inset-0 flex flex-col justify-end items-center h-screen pointer-events-auto cursor-pointer"
        style={{
          background:
            'linear-gradient(to bottom, transparent 0%, transparent 10%, rgba(255,255,255,0.4) 30%, rgba(255,255,255,0.8) 50%, rgba(255,255,255,0.95) 70%, white 100%)',
        }}
      >
        <div className="flex flex-col items-center gap-4 pb-8 px-6 w-full max-w-xl pointer-events-auto">
          {/* Count and Description */}
          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">
              {totalLaunches > 0
                ? `${totalLaunches} New Launches`
                : 'Discover New Launches'}
            </h1>
            <p className="text-base text-text-secondary">
              View and support launches or explore past launches by category
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col items-center gap-4 w-full">
            <button
              onClick={handleStartVoting}
              className="flex items-center justify-center gap-3 pl-1.5 px-4 bg-accent rounded-full shadow-lg font-semibold text-white cursor-pointer hover:shadow-xl transition-all hover:scale-105 max-w-xs"
            >
              <svg
                width="32"
                height="32"
                viewBox="0 0 76 76"
                fill="white"
                className="w-8 h-8"
              >
                <path d="M38 76C59 76 76 59 76 38C76 17 59 0 38 0C17 0 0 17 0 38C0 59 17 76 38 76ZM17.5 40.5L36.398 15.801C37.1988 14.801 38.7964 14.801 39.5972 15.801L58.4952 40.5C58.9952 41.1016 58.9952 41.8984 58.6944 42.6016C58.3936 43.3008 57.6944 43.7032 56.8936 43.7032H46.8936L46.8975 59.0002C46.8975 60.1018 45.9991 61.0002 44.8975 61.0002H31.1005C29.9989 61.0002 29.1005 60.1018 29.1005 59.0002V43.6992H19.1005C18.2997 43.6992 17.6005 43.3008 17.2997 42.5976C16.9989 41.8984 16.9989 41.1015 17.4989 40.4999L17.5 40.5Z" />
              </svg>
              <span className="py-2 font-bold text-lg">START VOTING</span>
            </button>
            <button
              onClick={handleExplore}
              className="flex items-center text-base justify-center gap-1 text-text-primary hover:text-accent font-medium cursor-pointer transition-colors"
            >
              Explore <FaArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Accent inner shadow overlay - on top of everything */}
      <div className="absolute inset-0 z-50 border-4 border-accent pointer-events-none rounded-lg sm:rounded-2xl" />
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);

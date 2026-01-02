import '../index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import React, { StrictMode, useState, useEffect, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Icon } from '../home/components/Icons';
import { FaChevronLeft, FaChevronRight, FaChevronRight as FaArrowRight } from 'react-icons/fa6';
import { FiTriangle } from 'react-icons/fi';
import { HiMenu } from 'react-icons/hi';
import {
  MONTHS,
  toDateString,
  getTodayString,
  getWeekStart,
  getWeekNumber,
  formatDateRange,
  formatWeekLabel,
} from '../home/utils/date';

type SplashProduct = {
  id: string;
  logo: string;
  title: string;
  description: string;
  upvotes: number;
  genre: string;
  tags?: string[];
  launchDate: string;
};

type LaunchPeriod = 'daily' | 'weekly';

const FUTURE_WEEKS = 10;
const PAST_WEEKS = 4;

const generateWeeks = (today: Date, postCreatedAt: Date) => {
  const weeks = [];
  const startOfCurrentWeek = getWeekStart(today);
  const startOfPostWeek = getWeekStart(postCreatedAt);

  const msInWeek = 7 * 24 * 60 * 60 * 1000;
  const weeksSincePost = Math.ceil((today.getTime() - startOfPostWeek.getTime()) / msInWeek);
  const pastWeeksToShow = Math.max(weeksSincePost, PAST_WEEKS);

  for (let i = -pastWeeksToShow; i <= FUTURE_WEEKS; i++) {
    const weekStart = new Date(startOfCurrentWeek);
    weekStart.setUTCDate(weekStart.getUTCDate() + i * 7);

    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
    weekEnd.setUTCHours(23, 59, 59, 999);

    const isCurrentWeek = i === 0;
    const isFuture = i > 0;
    const isBeforePost = weekStart < startOfPostWeek;

    weeks.push({
      weekNumber: getWeekNumber(weekStart),
      startDate: weekStart,
      endDate: weekEnd,
      label: formatWeekLabel(weekStart),
      dateRange: formatDateRange(weekStart, weekEnd),
      isFuture,
      isCurrentWeek,
      isBeforePost,
    });
  }

  return weeks;
};

const generateDays = (today: Date, postCreatedAt: Date) => {
  const days = [];
  const todayStr = toDateString(today);
  const postDateStr = toDateString(postCreatedAt);

  for (let i = -30; i <= 10; i++) {
    const date = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + i)
    );
    const dateStr = toDateString(date);

    const isToday = dateStr === todayStr;
    const isFuture = dateStr > todayStr;
    const isBeforePost = dateStr < postDateStr;

    days.push({
      date,
      day: date.getUTCDate(),
      month: MONTHS[date.getUTCMonth()] || '',
      isToday,
      isFuture,
      isBeforePost,
    });
  }

  return days;
};

const formatCountdown = (): string => {
  const now = new Date();
  const nowUTC = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    now.getUTCHours(),
    now.getUTCMinutes(),
    now.getUTCSeconds()
  );

  const midnightUTC = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    8,
    1,
    0
  );

  const diff = midnightUTC - nowUTC;

  if (diff <= 0) return 'Ended';

  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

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

const ProductCard = ({ product }: { product: SplashProduct }) => (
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
              <Icon name="view-grid" variant="outline" className="w-2.5 h-2.5" />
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
      <span className="text-xs sm:text-sm truncate text-text-tertiary">{product.upvotes}</span>
    </div>
  </div>
);

const Header = () => (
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
      <span className="text-text-secondary px-2 sm:px-3 py-1 text-sm font-semibold">Explore</span>
      <span className="text-text-primary px-2 sm:px-3 py-1 text-sm font-semibold relative">
        Launch
        <div className="absolute -bottom-1.5 left-1/2 transform -translate-x-1/2 w-12 h-[3px] bg-black rounded-full" />
      </span>
      <span className="text-text-secondary px-2 sm:px-3 py-1 text-sm font-semibold">Submit</span>
    </div>
    <div className="flex items-center gap-1 sm:gap-2">
      <div className="p-1.5">
        <HiMenu className="w-5 h-5 text-text-primary" />
      </div>
    </div>
  </header>
);

const WeekPicker = ({
  viewMode,
  selectedDate,
  postCreatedAt,
  countdown,
}: {
  viewMode: LaunchPeriod;
  selectedDate: Date;
  postCreatedAt: string;
  countdown: string;
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const today = useMemo(() => new Date(), []);
  const postDate = useMemo(() => new Date(postCreatedAt), [postCreatedAt]);

  const weeks = useMemo(() => generateWeeks(today, postDate), [today, postDate]);
  const days = useMemo(() => generateDays(today, postDate), [today, postDate]);

  const todayStr = getTodayString();

  useEffect(() => {
    if (scrollRef.current) {
      const container = scrollRef.current;
      const selectedElement = container.querySelector('[data-selected="true"]');
      if (selectedElement) {
        selectedElement.scrollIntoView({
          behavior: 'instant',
          block: 'nearest',
          inline: 'center',
        });
      }
    }
  }, [viewMode]);

  const formatSelectedDate = () => {
    const currentWeekStart = getWeekStart(today);
    const lastWeekStart = new Date(
      Date.UTC(
        currentWeekStart.getUTCFullYear(),
        currentWeekStart.getUTCMonth(),
        currentWeekStart.getUTCDate() - 7
      )
    );
    const lastWeekEnd = new Date(
      Date.UTC(
        lastWeekStart.getUTCFullYear(),
        lastWeekStart.getUTCMonth(),
        lastWeekStart.getUTCDate() + 6
      )
    );

    const selectedStr = toDateString(selectedDate);
    const currentStartStr = toDateString(currentWeekStart);
    const currentEndStr = toDateString(
      new Date(
        Date.UTC(
          currentWeekStart.getUTCFullYear(),
          currentWeekStart.getUTCMonth(),
          currentWeekStart.getUTCDate() + 6
        )
      )
    );
    const lastStartStr = toDateString(lastWeekStart);
    const lastEndStr = toDateString(lastWeekEnd);

    if (viewMode === 'weekly') {
      if (selectedStr >= currentStartStr && selectedStr <= currentEndStr)
        return 'Launching This Week';
      if (selectedStr >= lastStartStr && selectedStr <= lastEndStr) return 'Launched Last Week';
      return `Launched at Week ${getWeekNumber(selectedDate)}`;
    } else {
      if (selectedStr === todayStr) return 'Launching Today';
      const yesterday = new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 1)
      );
      const yesterdayStr = toDateString(yesterday);
      if (selectedStr === yesterdayStr) return 'Launched Yesterday';
      const month = MONTHS[selectedDate.getUTCMonth()];
      const day = selectedDate.getUTCDate();
      return `Launched on ${month} ${day}`;
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1 border-b border-border-secondary">
        <div className="flex flex-col sm:flex-row sm:items-start pt-1 sm:justify-between gap-1 border-b border-border-secondary px-5 max-sm:px-3">
          <div className="flex items-center justify-start gap-2">
            <span className="text-base font-bold text-text-primary">{formatSelectedDate()}</span>
            <div className="text-sm text-text-secondary text-left sm:text-right">
              Voting {countdown === 'Ended' ? 'ended' : `ends in ${countdown}`}
            </div>
          </div>
          <div className="flex items-center gap-3 w-fit text-xs sm:text-sm">
            {viewMode === 'daily' && (
              <span className="py-1 text-text-primary font-medium whitespace-nowrap flex-shrink-0 relative">
                Daily
                <div className="absolute -bottom-0.5 left-1/2 transform -translate-x-1/2 w-10 h-[3px] bg-text-primary rounded-full" />
              </span>
            )}
            {viewMode === 'weekly' && (
              <span className="py-1 text-text-primary font-medium whitespace-nowrap flex-shrink-0 relative">
                Weekly
                <div className="absolute -bottom-0.5 left-1/2 transform -translate-x-1/2 w-10 h-[3px] bg-text-primary rounded-full" />
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-0.5 px-3 h-[32px]">
          <div className="p-1.5 max-sm:p-0 rounded-full -mt-1.5 flex-shrink-0">
            <FaChevronLeft className="w-3 h-3 text-text-primary/20" />
          </div>
          <div
            ref={scrollRef}
            className="flex gap-2 overflow-x-auto scrollbar-hide scroll-smooth flex-1 snap-x snap-mandatory"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {viewMode === 'weekly' &&
              weeks.map((week) => {
                const isDisabled = week.isFuture || week.isBeforePost;
                const weekEndStr = toDateString(week.endDate);
                const isPast = weekEndStr < todayStr;
                const isCurrent = week.isCurrentWeek && !isDisabled;
                const selectedStr = toDateString(selectedDate);
                const weekStartStr = toDateString(week.startDate);
                const isSelected =
                  selectedStr >= weekStartStr && selectedStr <= weekEndStr && !isDisabled;

                return (
                  <div
                    key={week.weekNumber}
                    className={`flex flex-col items-center justify-start snap-center ${isDisabled ? 'opacity-50' : ''}`}
                  >
                    <div
                      data-selected={isSelected}
                      className={`flex flex-col items-center px-1 py-0.5 rounded-lg transition-all duration-200 flex-shrink-0 min-w-[100px] whitespace-nowrap ${
                        isDisabled
                          ? 'bg-transparent cursor-not-allowed text-text-muted'
                          : isCurrent
                            ? 'bg-accent/30 text-accent font-medium'
                            : isPast
                              ? 'text-text-tertiary opacity-70'
                              : 'text-text-primary'
                      } ${isSelected && !isCurrent ? 'font-bold' : ''}`}
                    >
                      <span
                        className={`text-sm ${isDisabled ? 'text-text-muted' : isCurrent ? 'text-accent font-medium' : isSelected ? 'text-text-primary font-bold' : 'text-text-primary'}`}
                      >
                        {week.label}
                      </span>
                    </div>
                    {isSelected && (
                      <span
                        className={`w-10 h-[3px] ${isSelected ? 'bg-text-primary' : 'bg-transparent'} rounded-full mt-1`}
                      />
                    )}
                  </div>
                );
              })}

            {viewMode === 'daily' &&
              (() => {
                type DayData = (typeof days)[0];
                type MonthGroup = { month: string; days: DayData[]; isBeforePost: boolean };
                const monthGroups: MonthGroup[] = [];
                let currentMonth = '';
                days.forEach((day: DayData) => {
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
                        <div
                          className={`sticky left-0 z-10 -mt-2 bg-bg-primary flex items-center pl-1 pr-2 py-1 font-bold text-sm ${group.days.some((day: DayData) => day.isToday) ? 'text-text-primary' : 'text-text-muted'}`}
                        >
                          {group.month}
                        </div>
                        <div className="flex items-center gap-1">
                          {group.days.map((day: DayData, index: number) => {
                            const isDisabled = day.isFuture || day.isBeforePost;
                            const isToday = day.isToday;
                            const selectedStr = toDateString(selectedDate);
                            const dayStr = toDateString(day.date);
                            const isSelected = dayStr === selectedStr && !isDisabled;

                            return (
                              <div
                                key={`${day.month}-${day.day}-${index}`}
                                className="flex flex-col items-center justify-start snap-center"
                              >
                                <div
                                  data-selected={isSelected}
                                  className={`flex flex-col items-center justify-center w-6 h-6 rounded-lg transition-all duration-200 ${
                                    isDisabled
                                      ? 'opacity-50 cursor-not-allowed text-text-muted'
                                      : isToday
                                        ? 'bg-accent/30 text-accent font-medium'
                                        : 'text-text-primary'
                                  } ${isSelected && !isToday ? 'font-bold' : ''}`}
                                >
                                  <span
                                    className={`text-sm ${isDisabled ? 'text-text-muted' : isToday ? 'text-accent font-medium' : isSelected ? 'text-text-primary font-bold' : 'text-text-primary'}`}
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

export const Splash = () => {
  const [products, setProducts] = useState<SplashProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalLaunches, setTotalLaunches] = useState(0);
  const [launchPeriod, setLaunchPeriod] = useState<LaunchPeriod>('weekly');
  const [selectedDate] = useState<Date>(() => new Date());
  const [countdown, setCountdown] = useState('');
  const [postCreatedAt, setPostCreatedAt] = useState<string>(new Date().toISOString());

  useEffect(() => {
    const updateCountdown = () => {
      setCountdown(formatCountdown());
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const subreddit = context.subredditName;
        if (!subreddit) {
          setLoading(false);
          return;
        }

        const settingsRes = await fetch('/api/post-settings');
        let period: LaunchPeriod = 'weekly';
        let createdAt = new Date().toISOString();

        if (settingsRes.ok) {
          const settings = await settingsRes.json();
          period = settings.launchPeriod || 'weekly';
          createdAt = settings.postCreatedAt || new Date().toISOString();
          setLaunchPeriod(period);
          setPostCreatedAt(createdAt);
        }

        const productsRes = await fetch(`/api/products?subreddit=${encodeURIComponent(subreddit)}`);

        if (productsRes.ok) {
          const allProducts: SplashProduct[] = await productsRes.json();
          console.log('[Splash] Total products fetched:', allProducts.length);
          console.log('[Splash] First product launchDate:', allProducts[0]?.launchDate);
          setTotalLaunches(allProducts.length);

          const todayStr = getTodayString();
          console.log('[Splash] Today string:', todayStr);

          const currentWeekStart = getWeekStart(new Date());
          const weekEnd = new Date(currentWeekStart);
          weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
          const weekStartStr = toDateString(currentWeekStart);
          const weekEndStr = toDateString(weekEnd);

          const filtered = allProducts.filter((p: SplashProduct) => {
            if (!p.launchDate) return false;
            const launchStr = toDateString(p.launchDate);

            if (period === 'daily') {
              const matches = launchStr === todayStr;
              console.log(
                '[Splash] Product:',
                p.title,
                'launchDate:',
                launchStr,
                'matches today:',
                matches
              );
              return matches;
            } else {
              return launchStr >= weekStartStr && launchStr <= weekEndStr;
            }
          });

          console.log('[Splash] Filtered products:', filtered.length);
          filtered.sort((a: SplashProduct, b: SplashProduct) => b.upvotes - a.upvotes);
          setProducts(filtered.slice(0, 3));
        } else {
          console.log('[Splash] Products API failed:', productsRes.status);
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

  const viewMode: LaunchPeriod = launchPeriod;

  return (
    <div className="flex relative flex-col h-screen overflow-hidden bg-bg-primary">
      <div className="pointer-events-none select-none">
        <Header />

        <main className="min-h-screen max-w-5xl mx-auto">
          <WeekPicker
            viewMode={viewMode}
            selectedDate={selectedDate}
            postCreatedAt={postCreatedAt}
            countdown={countdown}
          />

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
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      <div
        onClick={handleStartVoting}
        className="absolute inset-0 flex flex-col justify-end items-center h-screen pointer-events-auto cursor-pointer"
        style={{
          background:
            'linear-gradient(to bottom, transparent 0%, transparent 10%, rgba(255,255,255,0.4) 30%, rgba(255,255,255,0.8) 50%, rgba(255,255,255,0.95) 70%, white 100%)',
        }}
      >
        <div className="flex flex-col items-center gap-4 pb-8 px-6 w-full max-w-xl pointer-events-auto">
          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">
              {totalLaunches > 0 ? `${totalLaunches} New Launches` : 'Discover New Launches'}
            </h1>
            <p className="text-base text-text-secondary">
              {viewMode === 'weekly'
                ? "View and support this week's launches"
                : "View and support today's launches"}
            </p>
          </div>

          <div className="flex flex-col items-center gap-4 w-full">
            <button
              onClick={handleStartVoting}
              className="flex items-center justify-center gap-3 p-1.5 pr-4 bg-accent rounded-full shadow-lg font-semibold text-white cursor-pointer hover:shadow-xl transition-all hover:scale-105 max-w-xs"
            >
              <svg width="32" height="32" viewBox="0 0 76 76" fill="white" className="w-8 h-8">
                <path d="M38 76C59 76 76 59 76 38C76 17 59 0 38 0C17 0 0 17 0 38C0 59 17 76 38 76ZM17.5 40.5L36.398 15.801C37.1988 14.801 38.7964 14.801 39.5972 15.801L58.4952 40.5C58.9952 41.1016 58.9952 41.8984 58.6944 42.6016C58.3936 43.3008 57.6944 43.7032 56.8936 43.7032H46.8936L46.8975 59.0002C46.8975 60.1018 45.9991 61.0002 44.8975 61.0002H31.1005C29.9989 61.0002 29.1005 60.1018 29.1005 59.0002V43.6992H19.1005C18.2997 43.6992 17.6005 43.3008 17.2997 42.5976C16.9989 41.8984 16.9989 41.1015 17.4989 40.4999L17.5 40.5Z" />
              </svg>
              <span className="font-bold text-lg">START VOTING</span>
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
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);

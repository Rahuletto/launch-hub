import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { WeekPicker } from '../components/WeekPicker';
import { ProductCard } from '../components/Product';
import { ProductCardSkeletonList } from '../components/ProductCardSkeleton';
import { useProducts } from '../context/ProductContext';
import { useFilterKeys } from '../context/DatePickerContext';
import {
  getProductDateKey,
  getProductWeekKey,
  getProductMonthKey,
  isFuture,
  getWeekKey,
  getMonthKey,
  getTodayPSTString,
} from '../utils/pst';

const ITEMS_PER_PAGE = 10;

export const Home = () => {
  const { products, loading, error } = useProducts();
  const { viewMode, selectedDateKey, selectedWeekKey, selectedMonthKey } = useFilterKeys();
  const [displayCount, setDisplayCount] = useState(ITEMS_PER_PAGE);

  const filteredProducts = useMemo(() => {
    const todayPSTStr = getTodayPSTString();
    const todayWeekKey = getWeekKey(new Date());
    const todayMonthKey = getMonthKey(new Date());

    const filtered = products.filter((product) => {
      if (!product.launchDate) return false;

      // Never show future (scheduled) products in the Home feed
      if (isFuture(product.launchDate)) return false;

      switch (viewMode) {
        case 'daily': {
          const productDateKey = getProductDateKey(product.launchDate);
          // Special case: if user selects a future date in picker, show today
          if (selectedDateKey > todayPSTStr) return productDateKey === todayPSTStr;
          return productDateKey === selectedDateKey;
        }
        case 'weekly': {
          const productWeekKey = getProductWeekKey(product.launchDate);
          // Special case: if user selects a future week, show this week
          if (selectedWeekKey > todayWeekKey) return productWeekKey === todayWeekKey;
          return productWeekKey === selectedWeekKey;
        }
        case 'monthly': {
          const productMonthKey = getProductMonthKey(product.launchDate);
          if (productMonthKey !== selectedMonthKey) return false;

          // If looking at current month, cap to current week to avoid leaking the whole month
          if (selectedMonthKey === todayMonthKey) {
            const productWeekKey = getProductWeekKey(product.launchDate);
            return productWeekKey !== null && productWeekKey <= todayWeekKey;
          }

          // FOR PAST MONTHS (like Dec 2025): Show everything in the month!
          return true;
        }
        default:
          return false;
      }
    });

    filtered.sort((a, b) => b.upvotes - a.upvotes);
    return filtered;
  }, [products, viewMode, selectedDateKey, selectedWeekKey, selectedMonthKey]);

  useEffect(() => {
    setDisplayCount(ITEMS_PER_PAGE);
  }, [selectedDateKey, selectedWeekKey, selectedMonthKey, viewMode]);

  const displayedProducts = filteredProducts.slice(0, displayCount);
  const hasMore = displayCount < filteredProducts.length;
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const handleLoadMore = useCallback(() => {
    setDisplayCount((prev) => prev + ITEMS_PER_PAGE);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore) handleLoadMore();
      },
      { threshold: 0.1, rootMargin: '100px' }
    );
    const currentRef = loadMoreRef.current;
    if (currentRef) observer.observe(currentRef);
    return () => { if (currentRef) observer.unobserve(currentRef); };
  }, [hasMore, handleLoadMore]);

  if (loading) {
    return (
      <main className="min-h-screen max-w-5xl mx-auto">
        <WeekPicker />
        <div className="flex relative flex-col justify-center items-center px-3">
          <div className="flex gap-2 sm:gap-3 flex-col w-full max-w-4xl">
            <ProductCardSkeletonList count={6} />
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen">
        <WeekPicker />
        <div className="flex items-center justify-center py-8 px-3">
          <p className="text-accent">{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen max-w-5xl mx-auto">
      <WeekPicker />
      <div className="flex relative flex-col justify-center items-center">
        <div className="flex gap-2 sm:gap-3 flex-col w-full max-w-4xl">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-6 sm:py-8 text-text-tertiary text-sm sm:text-base flex flex-col gap-2">
              <p>No launches found for this period</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {displayedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
              {hasMore && (
                <div ref={loadMoreRef} className="flex justify-center py-4">
                  <div className="animate-pulse text-text-tertiary text-sm">Loading more...</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
};

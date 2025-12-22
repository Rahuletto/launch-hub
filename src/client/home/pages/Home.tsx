import { useMemo, useState, useEffect } from 'react';
import { WeekPicker } from '../components/WeekPicker';
import { ProductCard } from '../components/Product';
import { ProductCardSkeletonList } from '../components/ProductCardSkeleton';
import { useProducts } from '../context/ProductContext';
import { useDateRange } from '../context/DatePickerContext';

const ITEMS_PER_PAGE = 10;

const startOfDay = (date: Date | string | number) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const endOfDay = (date: Date | string | number) => {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
};

export const Home = () => {
  const { products, loading, error } = useProducts();
  const { dateRange } = useDateRange();
  const [displayCount, setDisplayCount] = useState(ITEMS_PER_PAGE);

  const filteredProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const launch = startOfDay(product.launchDate);
      const start = startOfDay(dateRange.start);
      const end = endOfDay(dateRange.end);

      return launch >= start && launch <= end;
    });

    // if (effectiveCategories.length > 0) {
    //   filtered = filtered.filter((product) =>
    //     effectiveCategories.some((cat) => cat.toLowerCase() === product.genre?.toLowerCase())
    //   );
    // }

    filtered.sort((a, b) => b.upvotes - a.upvotes);

    return filtered;
  }, [products, dateRange]);

  // Reset display count when filters change
  useEffect(() => {
    setDisplayCount(ITEMS_PER_PAGE);
  }, [dateRange]);

  const displayedProducts = filteredProducts.slice(0, displayCount);
  const hasMore = displayCount < filteredProducts.length;

  const handleLoadMore = () => {
    setDisplayCount((prev) => prev + ITEMS_PER_PAGE);
  };

  if (loading) {
    return (
      <main className="min-h-screen max-w-5xl mx-auto">
        <WeekPicker />
        <div className="flex relative flex-col justify-center items-center px-4">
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
        <div className="flex items-center justify-center py-8">
          <p className="text-accent">{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen max-w-5xl mx-auto">
      <WeekPicker />
      <div className="flex relative flex-col justify-center items-center px-4">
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
                <button
                  onClick={handleLoadMore}
                  className="mt-4 px-6 py-3 bg-bg-tertiary hover:bg-bg-hover text-text-primary font-medium rounded-lg cursor-pointer transition-colors mx-auto"
                >
                  Load More ({filteredProducts.length - displayCount} remaining)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
};

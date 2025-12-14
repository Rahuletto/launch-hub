import { useMemo } from 'react';
import { WeekPicker } from '../components/WeekPicker';
import { ProductCard } from '../components/Product';
import { useProducts } from '../context/ProductContext';
import { useCategories } from '../context/AppContext';
import { useDateRange } from '../context/DatePickerContext';

const startOfDay = (date: any) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const endOfDay = (date: any) => {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
};

export const Home = () => {
  const { products, loading, error } = useProducts();
  const { dateRange } = useDateRange();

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

  if (loading) {
    return (
      <main className="min-h-screen">
        <WeekPicker />
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin w-8 h-8 border-4 border-accent border-t-transparent rounded-full" />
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
      <div className="flex relative flex-col justify-center items-center px-4 sm:px-6 py-3 sm:py-4">
        <div className="flex gap-2 sm:gap-3 flex-col w-full max-w-4xl">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-6 sm:py-8 text-text-tertiary text-sm sm:text-base flex flex-col gap-2">
              <p>No products found for this period</p>
              {products.length > 0 && (
                <p className="text-xs">
                  ({products.length} other product{products.length === 1 ? '' : 's'} available in
                  other time periods)
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-1.5 sm:gap-2">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
};

import { useMemo } from 'react';
import { WeekPicker } from '../components/WeekPicker';
import { ProductCard } from '../components/Product';
import { useProducts } from '../context/ProductContext';
import { useCategories, useTags } from '../context/AppContext';

export const Home = () => {
  const { products, loading, error } = useProducts();
  const { effective: effectiveCategories } = useCategories();
  const { effective: effectiveTags } = useTags();

  const filteredProducts = useMemo(() => {
    if (effectiveCategories.length === 0 && effectiveTags.length === 0) {
      return products;
    }

    return products.filter((product) => {
      const categoryMatch =
        effectiveCategories.length === 0 ||
        effectiveCategories.some(
          (cat) => cat.toLowerCase() === product.genre?.toLowerCase()
        );

      return categoryMatch;
    });
  }, [products, effectiveCategories, effectiveTags]);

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
    <main className="min-h-screen">
      <WeekPicker />
      <div className="flex relative flex-col justify-center items-center px-6 py-4">
        <div className="flex gap-3 flex-col w-full max-w-4xl">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No products found</div>
          ) : (
            filteredProducts.map((product) => <ProductCard key={product.id} product={product} />)
          )}
        </div>
      </div>
    </main>
  );
};

import { WeekPicker } from '../components/WeekPicker';
import { ProductCard } from '../components/Product';
import { useProducts } from '../context/ProductContext';

export const Home = () => {
  const { products, loading, error } = useProducts();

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
          {products.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No products found</div>
          ) : (
            products.map((product) => <ProductCard key={product.id} product={product} />)
          )}
        </div>
      </div>
    </main>
  );
};

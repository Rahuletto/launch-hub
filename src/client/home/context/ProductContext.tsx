import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { Product } from '../../../shared/types/Product';
import { ProductData } from '../../../shared/types/api';
import { useSubreddit } from './AppContext';

type ProductContextValue = {
  products: Product[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  updateProduct: (product: Product) => void;
};

const ProductContext = createContext<ProductContextValue | null>(null);

type ProductProviderProps = {
  children: ReactNode;
};

export const ProductProvider = ({ children }: ProductProviderProps) => {
  const subredditName = useSubreddit();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const updateProduct = useCallback((updatedProduct: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p)));
  }, []);

  const fetchProducts = useCallback(async () => {
    if (!subredditName) {
      setLoading(false);
      setProducts([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/products?subreddit=${encodeURIComponent(subredditName)}`);

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to fetch products');
      }

      const data: ProductData[] = await res.json();
      const productInstances = data.map((productData) => new Product(productData, updateProduct));
      setProducts(productInstances);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [subredditName, updateProduct]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  return (
    <ProductContext.Provider
      value={{
        products,
        loading,
        error,
        refresh: fetchProducts,
        updateProduct,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
};

export const useProducts = () => {
  const context = useContext(ProductContext);
  if (!context) throw new Error('useProducts must be used within ProductProvider');
  return context;
};

export const useProduct = (productId: string): Product | null => {
  const { products } = useProducts();
  return products.find((p) => p.id === productId) ?? null;
};

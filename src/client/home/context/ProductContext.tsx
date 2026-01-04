import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useCallback,
  useRef,
  useMemo,
} from 'react';
import { Product } from '../../../shared/types/Product';
import { ProductData } from '../../../shared/types/api';
import { useSubreddit, useApp } from './AppContext';
import { isFuture, parsePSTDate } from '../utils/pst';
import { isValid } from 'date-fns';

type ProductContextValue = {
  // All products (including scheduled, under_review, etc.)
  allProducts: ProductData[];
  // Product instances for voting functionality (visible products only)
  products: Product[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  updateProduct: (product: Product) => void;
  updateProductData: (productData: ProductData) => void;
  removeProduct: (productId: string) => void;
  isRefreshing: boolean;
  // Derived data
  launchedProducts: ProductData[];
  scheduledProducts: ProductData[];
  userProducts: (username: string) => ProductData[];
  // Categories and tags extracted from all products
  allUsedCategories: string[];
  allUsedTags: string[];
  earliestLaunchDate: Date | null;
};

const ProductContext = createContext<ProductContextValue | null>(null);

type ProductProviderProps = {
  children: ReactNode;
};

export const ProductProvider = ({ children }: ProductProviderProps) => {
  const subredditName = useSubreddit();
  const { data: appData } = useApp();
  const isMod = appData?.isMod ?? false;
  const isAdmin = appData?.isAdmin ?? false;
  const canManage = isMod || isAdmin;

  const [allProducts, setAllProducts] = useState<ProductData[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isInitialLoad = useRef(true);

  const updateProduct = useCallback((updatedProduct: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p)));
    // Also update allProducts
    setAllProducts((prev) =>
      prev.map((p) => (p.id === updatedProduct.id ? updatedProduct.toJSON() : p))
    );
  }, []);

  const updateProductData = useCallback((productData: ProductData) => {
    setAllProducts((prev) => prev.map((p) => (p.id === productData.id ? productData : p)));
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === productData.id) {
          // Update the Product instance's data
          return new Product(productData, updateProduct);
        }
        return p;
      })
    );
  }, [updateProduct]);

  const removeProduct = useCallback((productId: string) => {
    setAllProducts((prev) => prev.filter((p) => p.id !== productId));
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  }, []);

  const fetchProducts = useCallback(async () => {
    if (!subredditName) {
      setLoading(false);
      setProducts([]);
      setAllProducts([]);
      return;
    }

    try {
      if (isInitialLoad.current) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setError(null);

      // Fetch ALL products if user can manage, otherwise just visible ones
      const endpoint = canManage
        ? '/api/mod/products'
        : `/api/products?subreddit=${encodeURIComponent(subredditName)}`;

      const res = await fetch(endpoint);

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to fetch products');
      }

      const data: ProductData[] = await res.json();
      setAllProducts(data);

      // Create Product instances for visible products (for voting functionality)
      const visibleProducts = data.filter((p) => {
        // Filter out removed/under_review/action_required for non-mods
        if (!canManage) {
          if (p.status === 'removed' || p.status === 'under_review' || p.status === 'action_required') {
            return false;
          }
        }
        return true;
      });

      const productInstances = visibleProducts.map(
        (productData) => new Product(productData, updateProduct)
      );
      setProducts(productInstances);
      isInitialLoad.current = false;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      if (isInitialLoad.current) {
        setProducts([]);
        setAllProducts([]);
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [subredditName, updateProduct, canManage]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  // Derived: launched products (date not in future)
  const launchedProducts = useMemo(() => {
    return allProducts.filter((p) => p.launchDate && !isFuture(p.launchDate));
  }, [allProducts]);

  // Derived: scheduled products (date in future)
  const scheduledProducts = useMemo(() => {
    return allProducts.filter((p) => p.launchDate && isFuture(p.launchDate));
  }, [allProducts]);

  // Derived: user's products
  const userProducts = useCallback(
    (username: string) => {
      return allProducts.filter((p) => p.authorName === username);
    },
    [allProducts]
  );

  // Extract all unique categories from all products
  const allUsedCategories = useMemo(() => {
    const categories = new Set<string>();
    for (const product of allProducts) {
      if (product.genre) {
        categories.add(product.genre);
      }
    }
    return Array.from(categories).sort();
  }, [allProducts]);

  // Extract all unique tags from all products
  const allUsedTags = useMemo(() => {
    const tags = new Set<string>();
    for (const product of allProducts) {
      for (const tag of product.tags || []) {
        tags.add(tag);
      }
    }
    return Array.from(tags).sort();
  }, [allProducts]);

  // Find the earliest launch date among all products
  const earliestLaunchDate = useMemo(() => {
    let earliest = '';
    for (const p of allProducts) {
      if (p.status === 'removed' || !p.launchDate) continue;
      // Get only the date part YYYY-MM-DD for stable comparison
      const launchDateStr = p.launchDate.split('T')[0] || '';
      if (launchDateStr && (earliest === '' || launchDateStr < earliest)) {
        earliest = launchDateStr;
      }
    }
    if (!earliest) return null;
    const d = parsePSTDate(earliest);
    return isValid(d) ? d : null;
  }, [allProducts]);

  return (
    <ProductContext.Provider
      value={{
        allProducts,
        products,
        loading,
        error,
        refresh: fetchProducts,
        updateProduct,
        updateProductData,
        removeProduct,
        isRefreshing,
        launchedProducts,
        scheduledProducts,
        userProducts,
        allUsedCategories,
        allUsedTags,
        earliestLaunchDate,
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

export const useAllProducts = () => {
  const { allProducts, launchedProducts, scheduledProducts, allUsedCategories, allUsedTags } =
    useProducts();
  return { allProducts, launchedProducts, scheduledProducts, allUsedCategories, allUsedTags };
};

export const useUserProducts = (username: string) => {
  const { userProducts, loading, error } = useProducts();
  return { products: userProducts(username), loading, error };
};

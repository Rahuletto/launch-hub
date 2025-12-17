import '../index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import React, { StrictMode, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Icon } from '../home/components/Icons';

type ProductLogo = {
  id: string;
  logo: string;
  title: string;
};

export const Splash = () => {
  const [products, setProducts] = useState<ProductLogo[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayCount, setTodayCount] = useState(0);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        // Get subreddit from context
        const subreddit = context.subredditName;
        if (!subreddit) {
          console.error('No subreddit context available');
          setLoading(false);
          return;
        }

        const res = await fetch(`/api/products?subreddit=${encodeURIComponent(subreddit)}`);
        if (res.ok) {
          const data = await res.json();

          // Sort all products by upvotes (descending)
          const sortedProducts = data
            .filter((p: { status: string }) => p.status === 'launched')
            .sort((a: { upvotes: number }, b: { upvotes: number }) => b.upvotes - a.upvotes);

          setTodayCount(sortedProducts.length);
          // Get up to 18 product logos for the grid
          setProducts(
            sortedProducts.slice(0, 18).map((p: { id: string; logo: string; title: string }) => ({
              id: p.id,
              logo: p.logo,
              title: p.title,
            }))
          );
        }
      } catch (error) {
        console.error('Error fetching products:', error);
      } finally {
        setLoading(false);
      }
    };
    void fetchProducts();
  }, []);

  const handleStartVoting = (e: React.MouseEvent) => {
    void requestExpandedMode(e.nativeEvent, 'home');
  };

  const handleExplore = (e: React.MouseEvent) => {
    // Navigate to explore via URL parameter or store in context
    void requestExpandedMode(e.nativeEvent, 'home');
  };

  return (
    <div
      className="flex relative flex-col justify-center items-center min-h-screen"
      style={{
        background: 'linear-gradient(180deg, #ffd6d6 0%, #ffb3b3 100%)',
      }}
    >
      {/* Product Icons Grid */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 w-full max-w-md">
        {/* Icons Grid */}
        <div className="grid grid-cols-6 gap-3 mb-8">
          {loading
            ? // Skeleton loaders
              Array.from({ length: 18 }).map((_, i) => (
                <div
                  key={i}
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-white/30 animate-pulse"
                />
              ))
            : products.map((product) => (
                <img
                  key={product.id}
                  src={product.logo}
                  alt={product.title}
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl object-cover shadow-md bg-white"
                />
              ))}
          {/* Fill remaining slots with empty placeholders if less than 18 products */}
          {!loading &&
            products.length < 18 &&
            Array.from({ length: 18 - products.length }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-white/20"
              />
            ))}
        </div>

        {/* Text Content */}
        <div className="flex flex-col items-center gap-2 text-center mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Discover new launches</h1>
          <p className="text-sm sm:text-base text-gray-600">
            View and support launches or explore
            <br />
            by category
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 w-full max-w-xs">
          <button
            onClick={handleStartVoting}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-accent rounded-full shadow-lg font-semibold text-white cursor-pointer hover:shadow-xl transition-shadow"
          >
            <Icon name="upvote" variant="fill" className="w-5 h-5 text-white" />
            Start Voting
          </button>
          <button
            onClick={handleExplore}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-accent rounded-full shadow-lg font-semibold text-white cursor-pointer hover:bg-accent transition-colors"
          >
            <Icon name="discover" variant="outline" className="w-5 h-5" />
            Explore
          </button>
        </div>
      </div>

      {/* Welcome message for logged in users */}
      {/* {context.username && (
        <div className="absolute top-4 left-4 text-sm text-gray-600">Hey {context.username} 👋</div>
      )} */}
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);

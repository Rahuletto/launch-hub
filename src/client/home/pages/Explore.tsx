import { useMemo, useState, useEffect } from 'react';
import { HiFilter, HiSortDescending, HiViewGrid, HiViewList } from 'react-icons/hi';
import { useProducts } from '../context/ProductContext';
import { useCategories, useTags } from '../context/AppContext';
import { ProductCard, ProductGridCard } from '../components/Product';
import { Icon } from '../components/Icons';

export const Explore = () => {
  const { products, loading, error } = useProducts();
  const { effective: effectiveCategories } = useCategories();
  const { effective: effectiveTags } = useTags();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [sort, setSort] = useState<'newest' | 'upvotes' | 'az'>('newest');
  const [displayMode, setDisplayMode] = useState<'list' | 'grid'>('list');
  const [displayCount, setDisplayCount] = useState(10);

  const categoriesWithProducts = useMemo(() => {
    const known = effectiveCategories
      .map((name) => {
        const items = products.filter((p) => p.genre?.toLowerCase() === name.toLowerCase());
        return { name, items };
      })
      .filter((entry) => entry.items.length > 0);

    const othersItems = products.filter(
      (p) =>
        p.genre && !effectiveCategories.some((cat) => cat.toLowerCase() === p.genre?.toLowerCase())
    );

    if (othersItems.length > 0) {
      known.push({ name: 'Others', items: othersItems });
    }

    return known;
  }, [effectiveCategories, products]);

  const categoryCards = useMemo(() => {
    const term = search.trim().toLowerCase();
    return categoriesWithProducts.filter(
      (entry) => !term || entry.name.toLowerCase().includes(term)
    );
  }, [categoriesWithProducts, search]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    let list = products.filter((p) => {
      if (categoryFilter !== 'all') {
        if (categoryFilter === 'Others') {
          const isKnown =
            p.genre && effectiveCategories.some((c) => c.toLowerCase() === p.genre?.toLowerCase());
          if (isKnown) return false;
        } else if (p.genre?.toLowerCase() !== categoryFilter.toLowerCase()) {
          return false;
        }
      }

      if (tagFilter !== 'all') {
        if (!p.tags.some((t) => t.toLowerCase() === tagFilter.toLowerCase())) {
          return false;
        }
      }

      if (!term) return true;

      const inTitle = p.title.toLowerCase().includes(term);
      const inDesc = p.description.toLowerCase().includes(term);
      const inTags = p.tags.some((t) => t.toLowerCase().includes(term));
      const inCategory = p.genre?.toLowerCase().includes(term);

      return inTitle || inDesc || inTags || inCategory;
    });

    if (sort === 'upvotes') {
      list = [...list].sort((a, b) => b.upvotes - a.upvotes);
    } else if (sort === 'az') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    } else {
      list = [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    return list;
  }, [products, search, categoryFilter, tagFilter, sort, effectiveCategories]);

  // Reset display count when filters change
  useEffect(() => {
    setDisplayCount(10);
  }, [search, categoryFilter, tagFilter, sort]);

  const displayedProducts = filteredProducts.slice(0, displayCount);
  const hasMore = displayCount < filteredProducts.length;

  const handleLoadMore = () => {
    setDisplayCount((prev) => prev + 10);
  };

  return (
    <main className="min-h-screen px-4 sm:px-6 py-6 sm:py-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-4 sm:gap-6">
        <header className="flex flex-col gap-1 sm:gap-2">
          <h1 className="text-xl sm:text-2xl font-bold">Explore</h1>
          <p className="text-text-secondary text-xs sm:text-sm">
            Discover products by category, search across the subreddit, and sort the latest
            launches.
          </p>
        </header>

        <div className="flex flex-col gap-3">
          <div className="relative">
            <Icon
              name="search"
              variant="outline"
              className="w-5 h-5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or categories"
              className="w-full pl-10 pr-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base bg-bg-primary"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 sm:pb-0">
              <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 border border-border-secondary rounded-lg bg-bg-elevated flex-shrink-0">
                <HiFilter className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-text-tertiary" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="text-xs sm:text-sm focus:outline-none bg-transparent cursor-pointer"
                >
                  <option value="all">All categories</option>
                  {effectiveCategories.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                  <option value="Others">Others</option>
                </select>
              </div>
              {effectiveTags.length > 0 && (
                <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 border border-border-secondary rounded-lg bg-bg-elevated flex-shrink-0">
                  <select
                    value={tagFilter}
                    onChange={(e) => setTagFilter(e.target.value)}
                    className="text-xs sm:text-sm focus:outline-none bg-transparent cursor-pointer"
                  >
                    <option value="all">All tags</option>
                    {effectiveTags.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 border border-border-secondary rounded-lg bg-bg-elevated flex-shrink-0">
                <HiSortDescending className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-text-tertiary" />
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as typeof sort)}
                  className="text-xs sm:text-sm focus:outline-none bg-transparent cursor-pointer"
                >
                  <option value="newest">Newest</option>
                  <option value="upvotes">Most upvotes</option>
                  <option value="az">A–Z</option>
                </select>
              </div>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-bg-tertiary rounded-lg self-end sm:self-auto">
              <button
                onClick={() => setDisplayMode('list')}
                className={`p-1.5 sm:p-2 rounded-md cursor-pointer transition-colors ${
                  displayMode === 'list' ? 'bg-bg-elevated shadow-sm' : 'hover:bg-bg-hover'
                }`}
              >
                <HiViewList className="w-4 h-4" />
              </button>
              <button
                onClick={() => setDisplayMode('grid')}
                className={`p-1.5 sm:p-2 rounded-md cursor-pointer transition-colors ${
                  displayMode === 'grid' ? 'bg-bg-elevated shadow-sm' : 'hover:bg-bg-hover'
                }`}
              >
                <HiViewGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-accent border-t-transparent rounded-full" />
          </div>
        ) : error ? (
          <div className="p-4 bg-error/10 text-error rounded-lg text-sm">{error}</div>
        ) : (
          <>
            {categoryCards.length > 0 && (
              <section className="flex flex-col gap-2 sm:gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base sm:text-lg font-semibold">Browse by category</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
                  {categoryCards.map(({ name, items }) => {
                    const visible = items.slice(0, 5);
                    const remaining = items.length - visible.length;
                    return (
                      <button
                        key={name}
                        onClick={() => setCategoryFilter(name)}
                        className="text-left p-3 border border-border-secondary rounded-xl hover:border-accent hover:shadow-sm cursor-pointer transition-colors bg-bg-elevated"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold">{name}</h3>
                          <span className="text-xs text-text-tertiary">
                            {items.length} product{items.length !== 1 ? 's' : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {visible.map((product) => (
                            <img
                              key={product.id}
                              src={product.logo}
                              alt={product.title}
                              className="w-8 h-8 rounded-md object-cover border border-border-secondary"
                            />
                          ))}
                          {remaining > 0 && (
                            <span className="text-xs font-semibold text-text-secondary px-2 py-1 bg-bg-tertiary rounded-md">
                              +{remaining}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            <section className="flex flex-col gap-2 sm:gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-semibold">
                  Products {categoryFilter !== 'all' ? `in ${categoryFilter}` : ''}
                </h2>
                <span className="text-xs text-text-tertiary">
                  {filteredProducts.length} result{filteredProducts.length === 1 ? '' : 's'}
                </span>
              </div>
              {filteredProducts.length === 0 ? (
                <div className="text-center py-8 sm:py-10 text-text-tertiary bg-bg-secondary rounded-xl text-sm sm:text-base">
                  No products found. Try adjusting your search or filters.
                </div>
              ) : displayMode === 'grid' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    {displayedProducts.map((product) => (
                      <ProductGridCard key={product.id} product={product} />
                    ))}
                  </div>
                  {hasMore && (
                    <button
                      onClick={handleLoadMore}
                      className="mt-4 px-6 py-3 bg-bg-tertiary hover:bg-bg-hover text-text-primary font-medium rounded-lg cursor-pointer transition-colors mx-auto"
                    >
                      Load More ({filteredProducts.length - displayCount} remaining)
                    </button>
                  )}
                </>
              ) : (
                <>
                  <div className="flex flex-col gap-2">
                    {displayedProducts.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                  {hasMore && (
                    <button
                      onClick={handleLoadMore}
                      className="mt-4 px-6 py-3 bg-bg-tertiary hover:bg-bg-hover text-text-primary font-medium rounded-lg cursor-pointer transition-colors mx-auto"
                    >
                      Load More ({filteredProducts.length - displayCount} remaining)
                    </button>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
};

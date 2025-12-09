import { useMemo, useState } from 'react';
import { HiSearch, HiFilter, HiSortDescending } from 'react-icons/hi';
import { useProducts } from '../context/ProductContext';
import { useCategories, useTags } from '../context/AppContext';
import { ProductCard } from '../components/Product';

export const Explore = () => {
  const { products, loading, error } = useProducts();
  const { effective: effectiveCategories } = useCategories();
  const { effective: effectiveTags } = useTags();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [sort, setSort] = useState<'newest' | 'upvotes' | 'az'>('newest');

  const categoriesWithProducts = useMemo(() => {
    return effectiveCategories
      .map((name) => {
        const items = products.filter(
          (p) => p.genre?.toLowerCase() === name.toLowerCase()
        );
        return { name, items };
      })
      .filter((entry) => entry.items.length > 0);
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
      const categoryMatch = effectiveCategories.length === 0 || 
        effectiveCategories.some(cat => cat.toLowerCase() === p.genre?.toLowerCase());
      
      const tagMatch = effectiveTags.length === 0 ||
        p.tags.some(tag => effectiveTags.some(et => et.toLowerCase() === tag.toLowerCase()));

      if (!categoryMatch && effectiveCategories.length > 0) return false;
      if (!tagMatch && effectiveTags.length > 0) return false;

      if (!term) return true;
      const inTitle = p.title.toLowerCase().includes(term);
      const inDesc = p.description.toLowerCase().includes(term);
      const inTags = p.tags.some((t) => t.toLowerCase().includes(term));
      const inCategory = p.genre?.toLowerCase().includes(term);
      return inTitle || inDesc || inTags || inCategory;
    });

    if (categoryFilter !== 'all') {
      list = list.filter(
        (p) => p.genre?.toLowerCase() === categoryFilter.toLowerCase()
      );
    }

    if (tagFilter !== 'all') {
      list = list.filter((p) =>
        p.tags.some((t) => t.toLowerCase() === tagFilter.toLowerCase())
      );
    }

    const sorted = [...list];
    if (sort === 'upvotes') {
      sorted.sort((a, b) => b.upvotes - a.upvotes);
    } else if (sort === 'az') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    return sorted;
  }, [products, search, categoryFilter, tagFilter, sort, effectiveCategories, effectiveTags]);

  return (
    <main className="min-h-screen px-6 py-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold">Explore</h1>
          <p className="text-gray-600 text-sm">
            Discover products by category, search across the subreddit, and sort the latest launches.
          </p>
        </header>

        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="flex-1 relative">
            <HiSearch className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or categories"
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>
          <div className="flex gap-2">
            <div className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg bg-white">
              <HiFilter className="w-4 h-4 text-gray-500" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-sm focus:outline-none bg-transparent cursor-pointer"
              >
                <option value="all">All categories</option>
                {effectiveCategories.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            {effectiveTags.length > 0 && (
              <div className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg bg-white">
                <select
                  value={tagFilter}
                  onChange={(e) => setTagFilter(e.target.value)}
                  className="text-sm focus:outline-none bg-transparent cursor-pointer"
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
            <div className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg bg-white">
              <HiSortDescending className="w-4 h-4 text-gray-500" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="text-sm focus:outline-none bg-transparent cursor-pointer"
              >
                <option value="newest">Newest</option>
                <option value="upvotes">Most upvotes</option>
                <option value="az">A–Z</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-accent border-t-transparent rounded-full" />
          </div>
        ) : error ? (
          <div className="p-4 bg-red-100 text-red-700 rounded-lg text-sm">{error}</div>
        ) : (
          <>
            {categoryCards.length > 0 && (
              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Browse by category</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {categoryCards.map(({ name, items }) => {
                    const visible = items.slice(0, 5);
                    const remaining = items.length - visible.length;
                    return (
                      <button
                        key={name}
                        onClick={() => setCategoryFilter(name)}
                        className="text-left p-3 border border-gray-200 rounded-xl hover:border-accent hover:shadow-sm cursor-pointer transition-colors bg-white"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold text-gray-900">{name}</h3>
                          <span className="text-xs text-gray-500">
                            {items.length} product{items.length !== 1 ? 's' : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {visible.map((product) => (
                            <img
                              key={product.id}
                              src={product.logo}
                              alt={product.title}
                              className="w-8 h-8 rounded-md object-cover border border-gray-200"
                            />
                          ))}
                          {remaining > 0 && (
                            <span className="text-xs font-semibold text-gray-600 px-2 py-1 bg-gray-100 rounded-md">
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

            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">
                  Products {categoryFilter !== 'all' ? `in ${categoryFilter}` : ''}
                </h2>
                <span className="text-xs text-gray-500">
                  {filteredProducts.length} result{filteredProducts.length === 1 ? '' : 's'}
                </span>
              </div>
              {filteredProducts.length === 0 ? (
                <div className="text-center py-10 text-gray-500 bg-gray-50 rounded-xl">
                  No products found. Try adjusting your search or filters.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {filteredProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
};

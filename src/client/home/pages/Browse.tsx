import { useMemo, useState } from 'react';
import { HiSortDescending } from 'react-icons/hi';
import { BiCategoryAlt } from 'react-icons/bi';
import { FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { useProducts } from '../context/ProductContext';
import { useCategories, useTags } from '../context/AppContext';
import { ProductCard } from '../components/Product';
import { useNavigate } from '../context/RouterContext';
import { Icon } from '../components/Icons';

type BrowseProps = {
  type: 'category' | 'tag';
  value: string;
};

export const Browse = ({ type, value }: BrowseProps) => {
  const { products, loading, error } = useProducts();
  const { effective: effectiveCategories } = useCategories();
  const { effective: effectiveTags } = useTags();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'newest' | 'upvotes' | 'az'>('newest');
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  const decodedValue = decodeURIComponent(value);
  const isOthersView = type === 'category' && decodedValue.toLowerCase() === 'others';

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    const decoded = decodedValue.toLowerCase();

    let list = products.filter((p) => {
      if (type === 'category') {
        if (isOthersView) {
          // In Others view, show items whose genre is NOT in effectiveCategories
          const isKnown =
            p.genre && effectiveCategories.some((c) => c.toLowerCase() === p.genre?.toLowerCase());
          if (isKnown) return false;
        } else {
          if (p.genre?.toLowerCase() !== decoded) return false;
        }
      } else {
        if (!p.tags.some((t) => t.toLowerCase() === decoded)) return false;
      }

      if (
        type !== 'category' &&
        effectiveCategories.length > 0 &&
        !effectiveCategories.some((cat) => cat.toLowerCase() === p.genre?.toLowerCase())
      ) {
        return false;
      }

      if (
        type !== 'tag' &&
        effectiveTags.length > 0 &&
        !p.tags.some((tag) => effectiveTags.some((et) => et.toLowerCase() === tag.toLowerCase()))
      ) {
        return false;
      }

      if (!term) return true;

      const inTitle = p.title.toLowerCase().includes(term);
      const inDesc = p.description.toLowerCase().includes(term);
      const inTags = p.tags.some((t) => t.toLowerCase().includes(term));

      return inTitle || inDesc || inTags;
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
  }, [
    products,
    search,
    sort,
    type,
    decodedValue,
    effectiveCategories,
    effectiveTags,
    isOthersView,
  ]);

  const groupedProducts = useMemo(() => {
    if (!isOthersView) return null;
    const groups: Record<string, typeof filteredProducts> = {};
    filteredProducts.forEach((p) => {
      const genre = p.genre || 'Unknown';
      if (!groups[genre]) groups[genre] = [];
      groups[genre]!.push(p);
    });
    return groups;
  }, [filteredProducts, isOthersView]);

  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const relatedItems = useMemo(() => {
    const decoded = decodedValue.toLowerCase();

    if (type === 'category') {
      return effectiveCategories.filter((cat) => cat.toLowerCase() !== decoded).slice(0, 5);
    }

    return effectiveTags.filter((tag) => tag.toLowerCase() !== decoded).slice(0, 8);
  }, [type, decodedValue, effectiveCategories, effectiveTags]);

  return (
    <main className="min-h-screen px-4 sm:px-6 py-6 sm:py-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-4 sm:gap-6">
        {/* Header */}
        <header className="flex flex-col gap-2 sm:gap-3">
          <button
            onClick={() => navigate('/explore')}
            className="text-xs sm:text-sm text-text-tertiary hover:text-accent cursor-pointer self-start"
          >
            ← Back to Explore
          </button>
          <div className="flex items-center gap-2 sm:gap-3">
            <div
              className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                type === 'category' ? 'bg-accent/10' : 'bg-info/10'
              }`}
            >
              {type === 'category' ? (
                <BiCategoryAlt className="w-5 h-5 sm:w-6 sm:h-6 text-accent" />
              ) : (
                <Icon name="tag" variant="fill" className="w-5 h-5 sm:w-6 sm:h-6 text-info" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-tertiary uppercase tracking-wide">
                {type === 'category' ? 'Category' : 'Tag'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold truncate">{decodedValue}</h1>
            </div>
          </div>
          <p className="text-text-secondary text-xs sm:text-sm">
            {type === 'category'
              ? `Browse all products in the ${decodedValue} category`
              : `Products tagged with #${decodedValue}`}
          </p>
        </header>

        {/* Search and Sort */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <div className="flex-1 relative">
            <Icon
              name="search"
              variant="outline"
              className="w-4 h-4 sm:w-5 sm:h-5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search in ${decodedValue}...`}
              className="w-full pl-9 sm:pl-10 pr-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base bg-bg-primary"
            />
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 border border-border-secondary rounded-lg bg-bg-elevated self-start sm:self-auto">
            <HiSortDescending className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-text-tertiary" />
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

        {/* Main content */}
        <div className="flex flex-col lg:flex-row gap-4 sm:gap-6">
          {/* Products list */}
          <div className="flex-1 min-w-0">
            {loading ? (
              <div className="flex justify-center py-10 sm:py-12">
                <div className="animate-spin w-6 h-6 sm:w-8 sm:h-8 border-4 border-accent border-t-transparent rounded-full" />
              </div>
            ) : error ? (
              <div className="p-3 sm:p-4 bg-error/10 text-error rounded-lg text-xs sm:text-sm">
                {error}
              </div>
            ) : (
              <section className="flex flex-col gap-2 sm:gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm text-text-tertiary">
                    {filteredProducts.length} product{filteredProducts.length === 1 ? '' : 's'}
                  </span>
                </div>
                {filteredProducts.length === 0 ? (
                  <div className="text-center py-8 sm:py-10 text-text-tertiary bg-bg-secondary rounded-xl text-sm sm:text-base">
                    No products found. Try adjusting your search.
                  </div>
                ) : (
                  <div
                    className={`flex flex-col ${groupedProducts && Object.entries(groupedProducts).length > 0 ? '' : 'gap-1.5 sm:gap-2'}`}
                  >
                    {isOthersView && groupedProducts
                      ? Object.entries(groupedProducts).map(([category, items]) => (
                          <div
                            key={category}
                            className="border-b border-border-secondary overflow-hidden"
                          >
                            <button
                              onClick={() => toggleCategory(category)}
                              className="w-full flex items-center justify-between p-3 sm:p-4 transition-colors"
                            >
                              <div className="flex items-center gap-2">
                                {expandedCategories[category] ? (
                                  <FaChevronUp className="w-3 h-3 text-text-tertiary" />
                                ) : (
                                  <FaChevronDown className="w-3 h-3 text-text-tertiary" />
                                )}
                                <h3 className="font-semibold text-sm sm:text-base">{category}</h3>
                                <span className="text-xs text-text-tertiary bg-bg-primary px-2 py-0.5 rounded-full">
                                  {items.length}
                                </span>
                              </div>
                            </button>
                            {expandedCategories[category] && (
                              <div className="flex flex-col gap-2 p-3 sm:p-4 border-t border-border-secondary">
                                {items.map((product) => (
                                  <ProductCard key={product.id} product={product} />
                                ))}
                              </div>
                            )}
                          </div>
                        ))
                      : filteredProducts.map((product) => (
                          <ProductCard key={product.id} product={product} />
                        ))}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Sidebar with related items */}
          {relatedItems.length > 0 && (
            <aside className="hidden lg:block w-64 shrink-0">
              <div className="sticky top-4">
                <h3 className="text-sm font-semibold text-text-primary mb-3">
                  {type === 'category' ? 'Other Categories' : 'Related Tags'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {relatedItems.map((item) => (
                    <button
                      key={item}
                      onClick={() => navigate(`/browse/${type}/${encodeURIComponent(item)}`)}
                      className="flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 bg-bg-tertiary text-text-primary rounded-full text-xs sm:text-sm hover:bg-bg-hover cursor-pointer transition-colors"
                    >
                      {type === 'category' ? (
                        <BiCategoryAlt className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      ) : (
                        <Icon name="tag" variant="outline" className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      )}
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </main>
  );
};

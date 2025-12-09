import { useMemo, useState } from 'react';
import { HiSearch, HiSortDescending } from 'react-icons/hi';
import { BiCategoryAlt } from 'react-icons/bi';
import { HiHashtag } from 'react-icons/hi2';
import { useProducts } from '../context/ProductContext';
import { useCategories, useTags } from '../context/AppContext';
import { ProductCard } from '../components/Product';
import { useNavigate } from '../context/RouterContext';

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

  const decodedValue = decodeURIComponent(value);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    let list = products.filter((p) => {
      if (type === 'category') {
        return p.genre?.toLowerCase() === decodedValue.toLowerCase();
      } else {
        return p.tags.some((t) => t.toLowerCase() === decodedValue.toLowerCase());
      }
    });

    // Also filter by effective categories/tags from mod settings
    list = list.filter((p) => {
      const categoryMatch = effectiveCategories.length === 0 || 
        effectiveCategories.some(cat => cat.toLowerCase() === p.genre?.toLowerCase());
      
      const tagMatch = effectiveTags.length === 0 ||
        p.tags.some(tag => effectiveTags.some(et => et.toLowerCase() === tag.toLowerCase()));

      if (!categoryMatch && effectiveCategories.length > 0) return false;
      if (!tagMatch && effectiveTags.length > 0) return false;

      return true;
    });

    // Apply search filter
    if (term) {
      list = list.filter((p) => {
        const inTitle = p.title.toLowerCase().includes(term);
        const inDesc = p.description.toLowerCase().includes(term);
        const inTags = p.tags.some((t) => t.toLowerCase().includes(term));
        return inTitle || inDesc || inTags;
      });
    }

    // Apply sorting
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
  }, [products, search, sort, type, decodedValue, effectiveCategories, effectiveTags]);

  // Get related categories/tags for sidebar suggestions
  const relatedItems = useMemo(() => {
    if (type === 'category') {
      // Show other categories
      return effectiveCategories
        .filter((cat) => cat.toLowerCase() !== decodedValue.toLowerCase())
        .slice(0, 5);
    } else {
      // Show other tags
      return effectiveTags
        .filter((tag) => tag.toLowerCase() !== decodedValue.toLowerCase())
        .slice(0, 8);
    }
  }, [type, decodedValue, effectiveCategories, effectiveTags]);

  return (
    <main className="min-h-screen px-6 py-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-6">
        {/* Header */}
        <header className="flex flex-col gap-3">
          <button
            onClick={() => navigate('/explore')}
            className="text-sm text-gray-500 hover:text-accent cursor-pointer self-start"
          >
            ← Back to Explore
          </button>
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              type === 'category' ? 'bg-accent/10' : 'bg-blue-100'
            }`}>
              {type === 'category' ? (
                <BiCategoryAlt className="w-6 h-6 text-accent" />
              ) : (
                <HiHashtag className="w-6 h-6 text-blue-600" />
              )}
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">
                {type === 'category' ? 'Category' : 'Tag'}
              </p>
              <h1 className="text-2xl font-bold">{decodedValue}</h1>
            </div>
          </div>
          <p className="text-gray-600 text-sm">
            {type === 'category' 
              ? `Browse all products in the ${decodedValue} category`
              : `Products tagged with #${decodedValue}`
            }
          </p>
        </header>

        {/* Search and Sort */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="flex-1 relative">
            <HiSearch className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search in ${decodedValue}...`}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>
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

        {/* Main content */}
        <div className="flex gap-6">
          {/* Products list */}
          <div className="flex-1">
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin w-8 h-8 border-4 border-accent border-t-transparent rounded-full" />
              </div>
            ) : error ? (
              <div className="p-4 bg-red-100 text-red-700 rounded-lg text-sm">{error}</div>
            ) : (
              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">
                    {filteredProducts.length} product{filteredProducts.length === 1 ? '' : 's'}
                  </span>
                </div>
                {filteredProducts.length === 0 ? (
                  <div className="text-center py-10 text-gray-500 bg-gray-50 rounded-xl">
                    No products found. Try adjusting your search.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {filteredProducts.map((product) => (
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
                <h3 className="text-sm font-semibold text-gray-700 mb-3">
                  {type === 'category' ? 'Other Categories' : 'Related Tags'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {relatedItems.map((item) => (
                    <button
                      key={item}
                      onClick={() => navigate(`/browse/${type}/${encodeURIComponent(item)}`)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-full text-sm hover:bg-gray-200 cursor-pointer transition-colors"
                    >
                      {type === 'category' ? (
                        <BiCategoryAlt className="w-3.5 h-3.5" />
                      ) : (
                        <HiHashtag className="w-3.5 h-3.5" />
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

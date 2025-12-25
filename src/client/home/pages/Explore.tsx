import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { HiSortDescending, HiChevronDown } from 'react-icons/hi';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa6';
import { BsHash } from 'react-icons/bs';
import { useProducts } from '../context/ProductContext';
import { useCategories, useTags } from '../context/AppContext';
import { ProductCard, ProductGridCard } from '../components/Product';
import { ProductCardSkeletonList } from '../components/ProductCardSkeleton';
import { Icon } from '../components/Icons';

type ExploreTab = 'home' | 'categories' | 'launches';

type ExploreProps = {
  initialCategory?: string | undefined;
  initialTag?: string | undefined;
  initialTab?: 'home' | 'categories' | 'launches' | undefined;
};

export const Explore = ({ initialCategory, initialTag, initialTab }: ExploreProps) => {
  const { products, loading, error } = useProducts();
  const { effective: effectiveCategories } = useCategories();
  const { effective: effectiveTags } = useTags();

  // Determine initial tab: use initialTab if provided, otherwise check for filters
  const hasInitialFilters = !!(initialCategory || initialTag);
  const defaultTab = initialTab || (hasInitialFilters ? 'launches' : 'home');
  const [activeTab, setActiveTab] = useState<ExploreTab>(defaultTab);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategory || 'all');
  const [tagFilter, setTagFilter] = useState<string>(initialTag || 'all');
  const [sort, setSort] = useState<'newest' | 'upvotes' | 'az'>('upvotes');
  const [displayMode, setDisplayMode] = useState<'list' | 'grid'>('list');
  const [displayCount, setDisplayCount] = useState(10);

  const carouselRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Update filters when URL params change
  useEffect(() => {
    if (initialCategory) {
      setCategoryFilter(initialCategory);
      setActiveTab('launches');
    }
    if (initialTag) {
      setTagFilter(initialTag);
      setActiveTab('launches');
    }
  }, [initialCategory, initialTag]);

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

  // Collect all unique "other" tags (tags not in effectiveTags)
  const otherTags = useMemo(() => {
    const allTags = new Set<string>();
    products.forEach((p) => {
      p.tags.forEach((tag) => {
        if (!effectiveTags.some((et) => et.toLowerCase() === tag.toLowerCase())) {
          allTags.add(tag);
        }
      });
    });
    return Array.from(allTags).sort((a, b) => a.localeCompare(b));
  }, [products, effectiveTags]);

  // Popular categories - sorted by items count
  const popularCategories = useMemo(() => {
    return [...categoriesWithProducts].sort((a, b) => b.items.length - a.items.length);
  }, [categoriesWithProducts]);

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

  // Top launches - with filters and sort applied
  const topLaunches = useMemo(() => {
    let list = products;

    // Apply category filter
    if (categoryFilter !== 'all') {
      if (categoryFilter === 'Others') {
        list = list.filter(
          (p) =>
            p.genre && !effectiveCategories.some((c) => c.toLowerCase() === p.genre?.toLowerCase())
        );
      } else {
        list = list.filter((p) => p.genre?.toLowerCase() === categoryFilter.toLowerCase());
      }
    }

    // Apply tag filter
    if (tagFilter !== 'all') {
      list = list.filter((p) => p.tags.some((t) => t.toLowerCase() === tagFilter.toLowerCase()));
    }

    // Apply search
    const term = search.trim().toLowerCase();
    if (term) {
      list = list.filter((p) => {
        const inTitle = p.title.toLowerCase().includes(term);
        const inDesc = p.description.toLowerCase().includes(term);
        const inTags = p.tags.some((t) => t.toLowerCase().includes(term));
        const inCategory = p.genre?.toLowerCase().includes(term);
        return inTitle || inDesc || inTags || inCategory;
      });
    }

    // Apply sort
    if (sort === 'upvotes') {
      return [...list].sort((a, b) => b.upvotes - a.upvotes);
    } else if (sort === 'az') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    } else {
      return [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
  }, [products, categoryFilter, tagFilter, search, effectiveCategories, sort]);

  // Reset display count when filters change
  useEffect(() => {
    setDisplayCount(10);
  }, [search, categoryFilter, tagFilter, sort]);

  const displayedProducts =
    activeTab === 'home'
      ? topLaunches.slice(0, displayCount)
      : filteredProducts.slice(0, displayCount);
  const hasMore =
    displayCount < (activeTab === 'home' ? topLaunches.length : filteredProducts.length);

  const handleLoadMore = useCallback(() => {
    setDisplayCount((prev) => prev + 10);
  }, []);

  // Infinite scroll with IntersectionObserver
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore) {
          handleLoadMore();
        }
      },
      { threshold: 0.1, rootMargin: '100px' }
    );

    const currentRef = loadMoreRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [hasMore, handleLoadMore]);

  const handleCategoryClick = (categoryName: string) => {
    setCategoryFilter(categoryName);
    setActiveTab('launches');
  };

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      // Get the first card's width + gap for proper alignment
      const firstCard = carouselRef.current.querySelector('[data-category-card]') as HTMLElement;
      const cardWidth = firstCard ? firstCard.offsetWidth + 12 : 350; // 12 = gap-3
      const scrollAmount = direction === 'left' ? -cardWidth * 2 : cardWidth * 2;
      carouselRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const renderCategoryCard = (entry: { name: string; items: typeof products }) => {
    const visible = entry.items.slice(0, 6);
    const remaining = entry.items.length - visible.length;

    return (
      <button
        key={entry.name}
        onClick={() => handleCategoryClick(entry.name)}
        className="text-left w-full p-3 border border-border-secondary rounded-xl hover:border-accent hover:shadow-sm cursor-pointer transition-colors bg-bg-elevated"
      >
        <div className="flex items-center gap-2 mb-2 w-full">
          <h3 className="font-semibold text-sm">{entry.name}</h3>
          <span className="text-xs text-text-tertiary">({entry.items.length})</span>
        </div>
        <div className="flex items-center">
          {visible.map((product, idx) => (
            <img
              key={product.id}
              src={product.logo}
              alt={product.title}
              className={`w-8 h-8 rounded-md object-cover border border-border-secondary bg-border-secondary ${idx > 0 ? '-ml-2' : ''}`}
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
  };

  return (
    <main className="min-h-screen">
      <div className="max-w-5xl mx-auto flex flex-col gap-2 sm:gap-3">
        {/* Header with Tabs */}
        <header className="flex items-center justify-between border-b pt-1 border-border-secondary px-5 max-sm:px-3">
          <h1 className="text-base font-bold text-text-primary">Explore</h1>
          <div className="flex items-center gap-4 text-sm">
            <button
              onClick={() => setActiveTab('categories')}
              className={`py-1 cursor-pointer transition-all duration-200 relative ${
                activeTab === 'categories'
                  ? 'text-text-primary font-medium'
                  : 'text-text-tertiary hover:text-text-secondary'
              }`}
            >
              Categories
              {activeTab === 'categories' && (
                <div className="absolute -bottom-0.5 left-1/2 transform -translate-x-1/2 w-10 h-[3px] bg-text-primary rounded-full" />
              )}
            </button>
            <button
              onClick={() => setActiveTab('launches')}
              className={`py-1 cursor-pointer transition-all duration-200 relative ${
                activeTab === 'launches'
                  ? 'text-text-primary font-medium'
                  : 'text-text-tertiary hover:text-text-secondary'
              }`}
            >
              Launches
              {activeTab === 'launches' && (
                <div className="absolute -bottom-0.5 left-1/2 transform -translate-x-1/2 w-10 h-[3px] bg-text-primary rounded-full" />
              )}
            </button>
          </div>
        </header>

        {loading ? (
          <div className="flex flex-col gap-4 px-3">
            {/* Skeleton for category cards */}
            <div className="flex flex-col gap-3">
              <div className="animate-pulse h-6 w-40 bg-bg-tertiary rounded" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="p-3 border border-border-secondary rounded-xl bg-bg-elevated"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className="animate-pulse h-5 w-24 bg-bg-tertiary rounded" />
                      <div className="animate-pulse h-4 w-8 bg-bg-tertiary rounded" />
                    </div>
                    <div className="flex items-center">
                      {Array.from({ length: 4 }).map((_, j) => (
                        <div
                          key={j}
                          className={`animate-pulse w-8 h-8 rounded-md bg-bg-tertiary ${j > 0 ? '-ml-2' : ''}`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* Skeleton for product list */}
            <div className="flex flex-col gap-3">
              <div className="animate-pulse h-6 w-32 bg-bg-tertiary rounded" />
              <ProductCardSkeletonList count={6} />
            </div>
          </div>
        ) : error ? (
          <div className="p-4 bg-error/10 text-error rounded-lg text-sm">{error}</div>
        ) : (
          <>
            {/* HOME TAB - Default View */}
            {activeTab === 'home' && (
              <>
                {/* Popular Categories - 2x2 Grid Carousel */}
                {popularCategories.length > 0 && (
                  <section className="flex flex-col gap-2 px-5 max-sm:px-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-medium">Popular Categories</h2>
                      <button
                        onClick={() => setActiveTab('categories')}
                        className="text-sm text-text-tertiary hover:text-accent cursor-pointer transition-colors"
                      >
                        See All
                      </button>
                    </div>

                    <div className="relative">
                      {/* Left Arrow */}
                      <button
                        onClick={() => scrollCarousel('left')}
                        className="absolute -left-2 top-1/2 -translate-y-1/2 z-10 p-2.5 bg-bg-elevated hover:bg-bg-hover rounded-full shadow-lg border border-border-secondary cursor-pointer transition-colors"
                        aria-label="Scroll left"
                      >
                        <FaChevronLeft className="w-3 h-3 text-text-primary/60" />
                      </button>

                      {/* 2x2 Grid Carousel */}
                      <div
                        ref={carouselRef}
                        className="overflow-x-auto scrollbar-hide scroll-smooth mx-1"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                      >
                        <div className="grid grid-rows-2 grid-flow-col gap-3 w-max snap-x snap-mandatory">
                          {popularCategories.map((cat) => (
                            <div
                              key={cat.name}
                              data-category-card
                              className="w-[46vw] min-w-[260px] max-w-[400px] snap-start"
                            >
                              {renderCategoryCard(cat)}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Right Arrow */}
                      <button
                        onClick={() => scrollCarousel('right')}
                        className="absolute -right-2 top-1/2 -translate-y-1/2 z-10 p-2.5 bg-bg-elevated hover:bg-bg-hover rounded-full shadow-lg border border-border-secondary cursor-pointer transition-colors"
                        aria-label="Scroll right"
                      >
                        <FaChevronRight className="w-3 h-3 text-text-primary/60" />
                      </button>
                    </div>
                  </section>
                )}

                {/* Top Launches */}
                <div className="border-t border-border-secondary" />
                <section className="flex flex-col gap-2">
                  {/* Header Row - Title, Grid/List Toggle, Search */}
                  <div className="px-5 max-sm:px-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-base sm:text-lg font-medium">Top Launches</h2>
                      <div className="flex items-center gap-2">
                        {/* Grid/List Toggle - Hidden on mobile */}
                        <div className="hidden sm:flex items-center gap-2">
                          <button
                            onClick={() => setDisplayMode('grid')}
                            className="p-1.5 cursor-pointer transition-colors hover:text-text-primary"
                          >
                            <Icon
                              name="view-grid"
                              variant={displayMode === 'grid' ? 'fill' : 'outline'}
                              className="w-4 h-4"
                            />
                          </button>
                          <button
                            onClick={() => setDisplayMode('list')}
                            className="p-1.5 cursor-pointer transition-colors hover:text-text-primary"
                          >
                            <Icon
                              name="list"
                              variant={displayMode === 'list' ? 'fill' : 'outline'}
                              className="w-4 h-4"
                            />
                          </button>
                        </div>

                        {/* Search */}
                        <div className="relative">
                          <Icon
                            name="search"
                            variant="outline"
                            className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2"
                          />
                          <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search"
                            className="w-[120px] sm:w-[160px] pl-9 pr-3 py-1.5 border border-border-secondary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm bg-bg-elevated"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Filters Row */}
                    <div className="flex w-full gap-2">
                      {/* Category Filter */}
                      <div className="flex items-center gap-2 px-3 py-2 border border-border-secondary rounded-lg bg-bg-elevated w-full relative">
                        <Icon
                          name="view-grid"
                          variant="outline"
                          className="w-4 h-4 text-text-tertiary"
                        />
                        <select
                          value={categoryFilter}
                          onChange={(e) => setCategoryFilter(e.target.value)}
                          className="text-sm focus:outline-none bg-transparent cursor-pointer w-full appearance-none pr-6"
                        >
                          <option value="all">All Categories</option>
                          {effectiveCategories.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                          <option value="Others">Others</option>
                        </select>
                        <HiChevronDown className="w-4 h-4 text-text-muted absolute right-2 pointer-events-none" />
                      </div>

                      {/* Tag Filter */}
                      {(effectiveTags.length > 0 || otherTags.length > 0) && (
                        <div className="flex items-center gap-2 px-3 py-2 border border-border-secondary rounded-lg bg-bg-elevated w-full relative">
                          <BsHash className="w-4 h-4 text-text-tertiary" />
                          <select
                            value={tagFilter}
                            onChange={(e) => setTagFilter(e.target.value)}
                            className="text-sm focus:outline-none bg-transparent cursor-pointer w-full appearance-none pr-6"
                          >
                            <option value="all">All Tags</option>
                            {effectiveTags.map((name) => (
                              <option key={name} value={name}>
                                {name}
                              </option>
                            ))}
                            {otherTags.length > 0 && effectiveTags.length > 0 && (
                              <option disabled>──────────</option>
                            )}
                            {otherTags.map((name) => (
                              <option key={name} value={name}>
                                {name}
                              </option>
                            ))}
                          </select>
                          <HiChevronDown className="w-4 h-4 text-text-muted absolute right-2 pointer-events-none" />
                        </div>
                      )}

                      {/* Sort */}
                      <div className="flex items-center gap-2 px-3 py-2 border border-border-secondary rounded-lg bg-bg-elevated w-full relative">
                        <HiSortDescending className="w-4 h-4 text-text-tertiary" />
                        <select
                          value={sort}
                          onChange={(e) => setSort(e.target.value as typeof sort)}
                          className="text-sm focus:outline-none bg-transparent cursor-pointer w-full appearance-none pr-6"
                        >
                          <option value="upvotes">Upvotes</option>
                          <option value="newest">Newest</option>
                          <option value="az">A–Z</option>
                        </select>
                        <HiChevronDown className="w-4 h-4 text-text-muted absolute right-2 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Product List */}
                  {displayedProducts.length === 0 ? (
                    <div className="text-center py-8 text-text-tertiary bg-bg-secondary rounded-xl text-sm">
                      No launches found.
                    </div>
                  ) : displayMode === 'grid' ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4">
                        {displayedProducts.map((product) => (
                          <ProductGridCard key={product.id} product={product} />
                        ))}
                      </div>
                      {hasMore && (
                        <div ref={loadMoreRef} className="flex justify-center py-4">
                          <div className="animate-pulse text-text-tertiary text-sm">
                            Loading more...
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex flex-col">
                        {displayedProducts.map((product) => (
                          <ProductCard key={product.id} product={product} />
                        ))}
                      </div>
                      {hasMore && (
                        <div ref={loadMoreRef} className="flex justify-center py-4">
                          <div className="animate-pulse text-text-tertiary text-sm">
                            Loading more...
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </section>
              </>
            )}

            {/* CATEGORIES TAB */}
            {activeTab === 'categories' && (
              <section className="flex flex-col gap-3 px-5 max-sm:px-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base sm:text-lg font-medium">All Categories</h2>
                  <span className="text-xs text-text-tertiary">
                    {categoriesWithProducts.length} categories
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {categoriesWithProducts.map((entry) => renderCategoryCard(entry))}
                </div>
              </section>
            )}

            {/* LAUNCHES TAB */}
            {activeTab === 'launches' && (
              <section className="flex flex-col gap-3 px-5 max-sm:px-3">
                {/* Header with Grid/List Toggle and Search */}
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-base sm:text-lg font-medium">
                    {categoryFilter !== 'all' ? `Launches / ${categoryFilter}` : 'All Launches'}
                  </h2>
                  <div className="flex items-center gap-2">
                    {/* Grid/List Toggle - Hidden on mobile */}
                    <div className="hidden sm:flex items-center gap-2">
                      <button
                        onClick={() => setDisplayMode('grid')}
                        className="p-1.5 cursor-pointer transition-colors hover:text-text-primary"
                      >
                        <Icon
                          name="view-grid"
                          variant={displayMode === 'grid' ? 'fill' : 'outline'}
                          className="w-5 h-5"
                        />
                      </button>
                      <button
                        onClick={() => setDisplayMode('list')}
                        className="p-1.5 cursor-pointer transition-colors hover:text-text-primary"
                      >
                        <Icon
                          name="list"
                          variant={displayMode === 'list' ? 'fill' : 'outline'}
                          className="w-5 h-5"
                        />
                      </button>
                    </div>

                    {/* Search */}
                    <div className="relative">
                      <Icon
                        name="search"
                        variant="outline"
                        className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2"
                      />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search"
                        className="w-[120px] sm:w-[160px] pl-9 pr-3 py-1.5 border border-border-secondary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm bg-bg-elevated"
                      />
                    </div>
                  </div>
                </div>

                {/* Filters */}
                <div className="flex gap-2">
                  {/* Category Filter */}
                  <div className="flex items-center gap-2 px-3 py-2 border border-border-secondary rounded-lg bg-bg-elevated w-full">
                    <Icon
                      name="view-grid"
                      variant="outline"
                      className="w-4 h-4 text-text-tertiary"
                    />
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="text-sm focus:outline-none bg-transparent cursor-pointer w-full"
                    >
                      <option value="all">All Categories</option>
                      {effectiveCategories.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                      <option value="Others">Others</option>
                    </select>
                  </div>

                  {/* Tag Filter */}
                  {(effectiveTags.length > 0 || otherTags.length > 0) && (
                    <div className="flex items-center gap-2 px-3 py-2 border border-border-secondary rounded-lg bg-bg-elevated w-full">
                      <BsHash className="w-4 h-4 text-text-tertiary" />
                      <select
                        value={tagFilter}
                        onChange={(e) => setTagFilter(e.target.value)}
                        className="text-sm focus:outline-none bg-transparent cursor-pointer w-full"
                      >
                        <option value="all">All Tags</option>
                        {effectiveTags.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                        {otherTags.length > 0 && effectiveTags.length > 0 && (
                          <option disabled>──────────</option>
                        )}
                        {otherTags.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Sort */}
                  <div className="flex items-center gap-2 px-3 py-2 border border-border-secondary rounded-lg bg-bg-elevated w-full">
                    <HiSortDescending className="w-4 h-4 text-text-tertiary" />
                    <select
                      value={sort}
                      onChange={(e) => setSort(e.target.value as typeof sort)}
                      className="text-sm focus:outline-none bg-transparent cursor-pointer w-full"
                    >
                      <option value="upvotes">Most upvotes</option>
                      <option value="newest">Newest</option>
                      <option value="az">A–Z</option>
                    </select>
                  </div>
                </div>

                {/* Results count */}
                <div className="text-xs text-text-tertiary">
                  {filteredProducts.length} result{filteredProducts.length === 1 ? '' : 's'}
                </div>

                {/* Products */}
                {filteredProducts.length === 0 ? (
                  <div className="text-center py-8 text-text-tertiary bg-bg-secondary rounded-xl text-sm">
                    No launches found. Try adjusting your search or filters.
                  </div>
                ) : displayMode === 'grid' ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                      {displayedProducts.map((product) => (
                        <ProductGridCard key={product.id} product={product} />
                      ))}
                    </div>
                    {hasMore && (
                      <div ref={loadMoreRef} className="flex justify-center py-4">
                        <div className="animate-pulse text-text-tertiary text-sm">
                          Loading more...
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex flex-col">
                      {displayedProducts.map((product) => (
                        <ProductCard key={product.id} product={product} />
                      ))}
                    </div>
                    {hasMore && (
                      <div ref={loadMoreRef} className="flex justify-center py-4">
                        <div className="animate-pulse text-text-tertiary text-sm">
                          Loading more...
                        </div>
                      </div>
                    )}
                  </>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
};

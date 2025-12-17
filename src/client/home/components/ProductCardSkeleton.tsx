/**
 * Skeleton loading components for ProductCard and ProductGridCard
 * These match the exact structure of the real cards for seamless loading UX
 */

type SkeletonProps = {
  className?: string;
};

const Skeleton = ({ className = '' }: SkeletonProps) => (
  <div className={`animate-pulse bg-bg-tertiary rounded ${className}`} />
);

/**
 * Skeleton for list view ProductCard
 * Matches the structure: logo | title + description + tags | upvote button
 */
export const ProductCardSkeleton = () => {
  return (
    <div className="flex flex-row gap-2 sm:gap-4 justify-between border-b border-border-secondary p-1.5 sm:p-2">
      <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
        {/* Logo skeleton */}
        <Skeleton className="w-10 h-10 sm:w-14 sm:h-14 rounded-lg flex-shrink-0" />

        <div className="min-w-0 flex-1 flex flex-col gap-1.5">
          {/* Title skeleton */}
          <Skeleton className="h-4 sm:h-5 w-3/4 rounded" />

          {/* Description skeleton */}
          <Skeleton className="h-3 w-full rounded" />

          {/* Tags skeleton */}
          <div className="flex items-center gap-1 sm:gap-1.5 mt-0.5">
            <Skeleton className="h-4 w-16 rounded-full" />
            <Skeleton className="h-4 w-12 rounded-full" />
          </div>
        </div>
      </div>

      {/* Upvote button skeleton */}
      <Skeleton className="min-w-[48px] max-w-[48px] h-14 sm:h-16 rounded-lg" />
    </div>
  );
};

/**
 * Skeleton for grid view ProductGridCard
 * Matches the structure: header (logo + title + upvote) | description | tags
 */
export const ProductGridCardSkeleton = () => {
  return (
    <div className="flex flex-col gap-2 p-3 sm:p-4 bg-bg-elevated border border-border-secondary rounded-xl">
      {/* Top Row: Logo + Title + Upvote */}
      <div className="flex items-center gap-3">
        {/* Logo skeleton */}
        <Skeleton className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex-shrink-0" />

        {/* Title skeleton */}
        <div className="flex-1 min-w-0">
          <Skeleton className="h-4 sm:h-5 w-3/4 rounded" />
        </div>

        {/* Upvote button skeleton */}
        <Skeleton className="min-w-[44px] h-10 rounded-lg flex-shrink-0" />
      </div>

      {/* Description skeleton - 2 lines */}
      <div className="flex flex-col gap-1">
        <Skeleton className="h-3 w-full rounded" />
        <Skeleton className="h-3 w-2/3 rounded" />
      </div>

      {/* Tags skeleton */}
      <div className="flex items-center gap-1.5 mt-auto">
        <Skeleton className="h-3 w-14 rounded" />
        <Skeleton className="h-3 w-10 rounded" />
        <Skeleton className="h-3 w-12 rounded" />
      </div>
    </div>
  );
};

type SkeletonListProps = {
  count?: number;
  variant?: 'list' | 'grid';
};

/**
 * Renders multiple skeleton cards
 * Use this to show loading state for a list of products
 */
export const ProductCardSkeletonList = ({ count = 5, variant = 'list' }: SkeletonListProps) => {
  const SkeletonComponent = variant === 'grid' ? ProductGridCardSkeleton : ProductCardSkeleton;

  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonComponent key={index} />
      ))}
    </>
  );
};

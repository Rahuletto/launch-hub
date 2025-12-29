type SkeletonProps = {
  className?: string;
};

const Skeleton = ({ className = '' }: SkeletonProps) => (
  <div className={`animate-pulse bg-bg-tertiary rounded ${className}`} />
);

export const ProductCardSkeleton = () => {
  return (
    <div className="flex flex-row gap-2 sm:gap-4 justify-between border-b border-border-secondary p-1.5 sm:p-2">
      <div className="flex items-start gap-2 sm:gap-4 flex-1 min-w-0">
        <Skeleton className="w-[4em] h-[4em] sm:w-14 sm:h-14 rounded-lg flex-shrink-0" />

        <div className="min-w-0 flex-1 flex flex-col gap-1.5">
          <Skeleton className="h-4 sm:h-5 w-3/4 rounded" />

          <Skeleton className="h-3 w-full rounded" />

          <div className="flex items-center gap-1 sm:gap-1.5 mt-0.5">
            <Skeleton className="h-4 w-16 rounded-full" />
            <Skeleton className="h-4 w-12 rounded-full" />
          </div>
        </div>
      </div>

      <Skeleton className="min-w-[48px] max-w-[48px] h-14 sm:h-16 rounded-lg" />
    </div>
  );
};

export const ProductGridCardSkeleton = () => {
  return (
    <div className="flex flex-col gap-2 p-3 sm:p-4 bg-bg-elevated border border-border-secondary rounded-xl">
      <div className="flex items-center gap-3">
        <Skeleton className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex-shrink-0" />

        <div className="flex-1 min-w-0">
          <Skeleton className="h-4 sm:h-5 w-3/4 rounded" />
        </div>

        <Skeleton className="min-w-[44px] h-10 rounded-lg flex-shrink-0" />
      </div>

      <div className="flex flex-col gap-1">
        <Skeleton className="h-3 w-full rounded" />
        <Skeleton className="h-3 w-2/3 rounded" />
      </div>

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

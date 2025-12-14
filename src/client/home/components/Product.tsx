import { type MouseEvent } from 'react';
import { useOpenProductModal } from '../context/ModalContext';
import { Product } from '../../../shared/types/Product';
import { useUser, useCategories } from '../context/AppContext';
import { useNavigate } from '../context/RouterContext';
import { CategoryBadge, TagList } from './Badges';
import { Icon } from './Icons';

type ProductCardProps = {
  product: Product;
};

export const ProductCard = ({ product }: ProductCardProps) => {
  const openProductModal = useOpenProductModal();
  const user = useUser();
  const { effective: categories } = useCategories();
  const navigate = useNavigate();

  const isUpvoted = user ? product.hasUpvoted(user.userId) : false;
  const handleUpvoteClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!user) return;
    void product.toggleUpvote(user.userId);
  };

  const isKnownCategory =
    product.genre && categories.some((c) => c.toLowerCase() === product.genre?.toLowerCase());
  const displayGenre = isKnownCategory ? product.genre : `Others (${product.genre})`;
  const genreTooltip = isKnownCategory ? undefined : `Others (${product.genre})`;

  const handleCategoryClick = (e: MouseEvent) => {
    if (!product.genre) return;

    e.stopPropagation();
    if (!isKnownCategory) {
      navigate('/browse/category/Others');
    }
  };

  return (
    <div
      onClick={() => openProductModal(product.id)}
      className="flex flex-row gap-2 sm:gap-4 justify-between group hover:bg-bg-hover rounded-xl p-1.5 sm:p-2 cursor-pointer"
    >
      <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
        <img
          src={product.logo}
          alt={product.title}
          className="w-10 h-10 sm:w-14 sm:h-14 rounded-lg object-cover bg-bg-tertiary flex-shrink-0"
        />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm sm:text-base font-bold truncate group-hover:text-accent transition-colors">
            {product.title}
          </h3>
          <p className="text-xs text-text-tertiary line-clamp-1">{product.description}</p>
          {/* Tags and Category */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mt-1 sm:mt-1.5">
            {product.genre && (
              <CategoryBadge
                onClick={!isKnownCategory ? handleCategoryClick : undefined}
                title={genreTooltip}
              >
                {displayGenre}
              </CategoryBadge>
            )}
            <TagList tags={product.tags || []} maxDisplay={2} />
          </div>
        </div>
      </div>
      <button
        onClick={handleUpvoteClick}
        disabled={!user}
        className={`flex items-center min-w-[48px] sm:min-w-[64px] max-w-[48px] sm:max-w-[64px] rounded-lg p-1.5 sm:p-2 flex-col justify-center gap-1 sm:gap-2 cursor-pointer transition-all duration-150 active:scale-95 ${
          isUpvoted
            ? 'bg-accent text-white hover:bg-accent-hover'
            : 'hover:bg-accent/10 bg-bg-secondary'
        } ${!user ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {isUpvoted ? (
          <Icon name="upvote" variant="fill" className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
        ) : (
          <Icon
            name="upvote"
            variant="outline"
            className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-text-tertiary"
          />
        )}
        <span
          className={`text-xs sm:text-sm ${isUpvoted ? 'text-white font-semibold' : 'text-text-tertiary'}`}
        >
          {product.upvotes}
        </span>
      </button>
    </div>
  );
};

export const ProductGridCard = ({ product }: ProductCardProps) => {
  const openProductModal = useOpenProductModal();
  const user = useUser();
  const { effective: categories } = useCategories();
  const navigate = useNavigate();
  const isUpvoted = user ? product.hasUpvoted(user.userId) : false;

  const handleUpvoteClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!user) return;
    void product.toggleUpvote(user.userId);
  };

  const isKnownCategory =
    product.genre && categories.some((c) => c.toLowerCase() === product.genre?.toLowerCase());
  const displayGenre = isKnownCategory ? product.genre : 'Others';
  const genreTooltip = isKnownCategory ? undefined : `Others (${product.genre})`;

  const handleCategoryClick = (e: MouseEvent) => {
    if (!product.genre) return;

    e.stopPropagation();
    if (!isKnownCategory) {
      navigate('/browse/category/Others');
    }
  };

  return (
    <div
      onClick={() => openProductModal(product.id)}
      className="flex flex-col gap-2 sm:gap-3 p-3 sm:p-4 bg-bg-elevated border border-border-secondary rounded-xl hover:border-accent hover:shadow-md cursor-pointer transition-all group"
    >
      <div className="flex items-start gap-2 sm:gap-3">
        <img
          src={product.logo}
          alt={product.title}
          className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl object-cover bg-bg-tertiary border border-border-secondary flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <h3 className="text-sm sm:text-base font-bold truncate group-hover:text-accent transition-colors">
            {product.title}
          </h3>
          <p className="text-xs text-text-tertiary line-clamp-2 mt-0.5 sm:mt-1">
            {product.description}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between mt-auto pt-2 border-t border-border-secondary">
        <div className="flex flex-wrap gap-1">
          {product.genre && (
            <CategoryBadge
              onClick={!isKnownCategory ? handleCategoryClick : undefined}
              title={genreTooltip}
            >
              {displayGenre}
            </CategoryBadge>
          )}
          <TagList tags={product.tags || []} maxDisplay={2} />
        </div>
        <button
          onClick={handleUpvoteClick}
          disabled={!user}
          className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg cursor-pointer transition-all duration-150 active:scale-95 ${
            isUpvoted
              ? 'bg-accent text-white hover:bg-accent-hover'
              : 'bg-bg-secondary text-text-secondary hover:bg-accent/10'
          } ${!user ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {isUpvoted ? (
            <Icon name="upvote" variant="fill" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          ) : (
            <Icon name="upvote" variant="outline" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          )}
          <span className="text-xs sm:text-sm font-medium">{product.upvotes}</span>
        </button>
      </div>
    </div>
  );
};

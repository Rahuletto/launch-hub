import { type MouseEvent } from 'react';
import { useOpenProductModal } from '../context/ModalContext';
import { Product } from '../../../shared/types/Product';
import { useUser, useCategories } from '../context/AppContext';
import { useNavigate } from '../context/RouterContext';
import { CategoryBadge } from './Badges';
import { Icon } from './Icons';
import { FiTriangle } from 'react-icons/fi';
import { BsFillTriangleFill } from 'react-icons/bs';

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
      navigate('/explore?category=Others');
    } else {
      navigate(`/explore?category=${product.genre}`);
    }
  };

  return (
    <div
      onClick={() => openProductModal(product.id)}
      className="flex flex-row gap-2 mx-3 sm:gap-4 justify-between group hover:bg-bg-hover/20 border-b border-border-secondary p-2 cursor-pointer"
    >
      <div className="flex items-start sm:items-center gap-2 sm:gap-4 flex-1 min-w-0">
        <img
          src={product.logo}
          alt={product.title}
          className="w-14 h-14 rounded-lg border border-border-secondary object-cover bg-bg-tertiary flex-shrink-0"
        />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold truncate group-hover:text-accent transition-colors">
            {product.title}
          </h3>
          <p className="text-sm text-text-tertiary sm:truncate max-sm:line-clamp-2 max-sm:whitespace-normal">
            {product.description}
          </p>
          {/* Tags and Category - single line with overflow hidden */}
          <div className="flex items-center gap-1 sm:gap-1.5 overflow-hidden">
            {product.genre && (
              <CategoryBadge onClick={handleCategoryClick} title={genreTooltip}>
                {displayGenre}
              </CategoryBadge>
            )}
            {/* Show 2 tags on mobile, 4 on desktop */}
            {product.tags?.slice(0, 2).map((tag) => (
              <button
                key={tag}
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/explore?tag=${encodeURIComponent(tag)}`);
                }}
                className="text-xs text-text-muted hover:text-accent transition-colors truncate max-w-[80px] flex-shrink-0"
              >
                #{tag}
              </button>
            ))}
            {/* 3rd and 4th tags only on desktop */}
            {product.tags?.slice(2, 4).map((tag) => (
              <button
                key={tag}
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/explore?tag=${encodeURIComponent(tag)}`);
                }}
                className="hidden sm:block text-xs text-text-muted hover:text-accent transition-colors truncate max-w-[80px] flex-shrink-0"
              >
                #{tag}
              </button>
            ))}
            {/* +X count for remaining tags - desktop shows after 4, mobile shows after 2 */}
            {product.tags && product.tags.length > 4 && (
              <span className="hidden sm:block text-xs text-text-tertiary flex-shrink-0">
                +{product.tags.length - 4}
              </span>
            )}
            {product.tags && product.tags.length > 2 && (
              <span className="sm:hidden text-xs text-text-tertiary flex-shrink-0">
                +{product.tags.length - 2}
              </span>
            )}
          </div>
        </div>
      </div>
      <button
        onClick={handleUpvoteClick}
        disabled={!user}
        className={`flex items-center min-w-[48px] border max-w-[48px] rounded-lg p-1.5 sm:p-2 flex-col justify-center gap-1 sm:gap-2 cursor-pointer transition-all duration-150 active:scale-95 ${
          isUpvoted
            ? 'bg-accent text-white border-transparent hover:border-accent'
            : 'border-transparent hover:border-accent bg-bg-secondary'
        } ${!user ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {isUpvoted ? (
          <BsFillTriangleFill className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
        ) : (
          <FiTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-text-tertiary" />
        )}
        <span
          className={`text-xs sm:text-sm truncate ${isUpvoted ? 'text-white font-semibold' : 'text-text-tertiary'}`}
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
      navigate('/explore?category=Others');
    }
  };

  return (
    <div
      onClick={() => openProductModal(product.id)}
      className="flex flex-col gap-2 p-3 sm:p-4 bg-bg-elevated border border-border-secondary rounded-xl hover:border-accent hover:shadow-md cursor-pointer transition-all group"
    >
      {/* Top Row: Logo + Title + Upvote */}
      <div className="flex items-center gap-3">
        <img
          src={product.logo}
          alt={product.title}
          className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg border border-border-secondary object-cover bg-bg-tertiary flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold line-clamp-1 group-hover:text-accent transition-colors leading-tight truncate">
            {product.title}
          </h3>
        </div>
        <button
          onClick={handleUpvoteClick}
          disabled={!user}
          className={`flex flex-col items-center justify-center min-w-[44px] px-2 py-1.5 rounded-lg border cursor-pointer transition-all duration-150 active:scale-95 flex-shrink-0 ${
            isUpvoted
              ? 'bg-accent border-accent text-white'
              : 'bg-bg-primary border-border-secondary text-text-secondary hover:border-accent'
          } ${!user ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {isUpvoted ? (
            <BsFillTriangleFill className="w-3 h-3" />
          ) : (
            <FiTriangle className="w-3 h-3" />
          )}
          <span className="text-xs font-medium mt-0.5">{product.upvotes}</span>
        </button>
      </div>

      {/* Description */}
      <p className="text-sm text-text-tertiary sm:truncate max-sm:line-clamp-2 max-sm:whitespace-normal">
        {product.description}
      </p>

      {/* Tags Row */}
      <div className="flex items-center gap-1.5 flex-wrap text-xs text-text-tertiary mt-auto">
        {product.genre && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (!isKnownCategory) {
                handleCategoryClick(e);
              } else {
                navigate(`/explore?category=${encodeURIComponent(product.genre!.split(',')[0]!)}`);
              }
            }}
            className="flex items-center gap-1 hover:text-accent transition-colors"
            title={genreTooltip}
          >
            <Icon name="view-grid" variant="outline" className="w-3 h-3" />
            {displayGenre}
          </button>
        )}
        {product.tags &&
          product.tags.slice(0, 2).map((tag) => (
            <button
              key={tag}
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/explore?tag=${encodeURIComponent(tag)}`);
              }}
              className="hover:text-accent transition-colors"
            >
              #{tag}
            </button>
          ))}
      </div>
    </div>
  );
};

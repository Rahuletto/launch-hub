import { ReactNode } from 'react';
import { navigateTo } from '@devvit/web/client';
import { useOpenProductModal } from '../context/ModalContext';
import { useLaunchPeriod, useCategories, useTags } from '../context/AppContext';
import { useNavigate } from '../context/RouterContext';
import { formatLaunchDate } from '../utils/formatLaunchDate';
import { isFuture } from '../utils/pst';
import { ProductData } from '../../../shared/types/api';
import { FiExternalLink, FiCalendar, FiTriangle } from 'react-icons/fi';
import { HiOutlineUser } from 'react-icons/hi';
import { Icon } from './Icons';

type ModProductCardProps = {
  product: ProductData;
  actions?: ReactNode;
  bottomRightContent?: ReactNode;
  showAuthorLink?: boolean;
  noBorder?: boolean;
};

export const ModProductCard = ({
  product,
  actions,
  bottomRightContent,
  showAuthorLink = true,
  noBorder = false,
}: ModProductCardProps) => {
  const openProductModal = useOpenProductModal();
  const launchPeriod = useLaunchPeriod();
  const navigate = useNavigate();
  const { effective: officialCategories } = useCategories();
  const { effective: officialTags } = useTags();

  const isKnownCategory = officialCategories.some(
    (cat) => cat.toLowerCase() === product.genre?.toLowerCase()
  );

  const displayGenre = !product.genre
    ? null
    : isKnownCategory
      ? product.genre
      : `Others - ${product.genre}`;

  const otherTags = (product.tags || []).filter(
    (tag) => !officialTags.some((ot) => ot.toLowerCase() === tag.toLowerCase())
  );
  const officialTagsOnly = (product.tags || []).filter((tag) =>
    officialTags.some((ot) => ot.toLowerCase() === tag.toLowerCase())
  );

  return (
    <div
      className={`bg-bg-elevated p-3 relative ${noBorder ? '' : 'border border-border-secondary rounded-xl'}`}
    >
      {actions && (
        <div className="absolute top-2 right-2 flex items-center gap-0.5 bg-bg-elevated/80 backdrop-blur-sm rounded-lg p-0.5">
          {actions}
        </div>
      )}

      <div className="flex items-start gap-3">
        <img
          src={product.logo}
          alt={product.title}
          className="w-[4em] h-[4em] rounded-lg object-cover flex-shrink-0 bg-bg-tertiary border border-border-secondary"
        />

        <div className="flex-1 min-w-0 flex flex-col gap-1 pr-20">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              onClick={() => openProductModal(product.id)}
              className="font-bold text-sm text-text-primary hover:text-accent cursor-pointer truncate"
            >
              {product.title}
            </button>
            {product.link && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  void navigateTo(product.link!);
                }}
                className="text-text-tertiary hover:text-accent flex-shrink-0 cursor-pointer"
                title="Visit Launch"
              >
                <FiExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <p className="text-sm text-text-secondary truncate">{product.description}</p>

          <div className="flex items-center gap-2 overflow-hidden whitespace-nowrap">
            {displayGenre && (
              <span className="flex items-center gap-1 text-xs text-text-tertiary">
                <Icon name="view-grid" variant="outline" className="w-3 h-3 flex-shrink-0" />
                <span className="truncate max-w-[100px]">{displayGenre}</span>
              </span>
            )}
            {officialTagsOnly.slice(0, 3).map((tag) => (
              <span key={tag} className="text-xs text-text-tertiary">
                #{tag}
              </span>
            ))}
            {(officialTagsOnly.length ?? 0) > 3 && (
              <span className="text-xs text-text-muted">+{(officialTagsOnly.length ?? 0) - 3}</span>
            )}
            {otherTags.length > 0 && (
              <span className="text-xs text-text-muted">
                +{otherTags.length} other{otherTags.length > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-border-secondary">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-text-tertiary">
          <span className="flex items-center gap-1">
            <FiTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="text-xs sm:text-sm">{product.upvotes}</span>
          </span>
          <span className="flex items-center gap-1">
            <FiCalendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="text-xs sm:text-sm">
              {formatLaunchDate(product.launchDate, launchPeriod)}
            </span>
          </span>
          {showAuthorLink && (
            <button
              onClick={() => navigate(`/account/${product.authorName}`)}
              className="flex items-center gap-1 hover:text-accent hover:underline cursor-pointer text-xs sm:text-sm"
            >
              <HiOutlineUser className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>u/{product.authorName}</span>
            </button>
          )}
        </div>

        {bottomRightContent && <div className="flex items-center gap-2">{bottomRightContent}</div>}
      </div>
    </div>
  );
};

type ActionButtonProps = {
  onClick: () => void;
  title: string;
  icon: ReactNode;
  variant?: 'default' | 'danger';
};

export const ActionButton = ({ onClick, title, icon, variant = 'default' }: ActionButtonProps) => (
  <button
    onClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
    className={`p-1.5 rounded-lg cursor-pointer transition-colors ${variant === 'danger'
      ? 'text-text-tertiary hover:text-error hover:bg-error/10'
      : 'text-text-tertiary hover:text-accent hover:bg-bg-hover'
      }`}
    title={title}
  >
    {icon}
  </button>
);

export const StatusBadge = ({
  status,
  launchDate,
  reviewNotes,
}: {
  status: ProductData['status'];
  launchDate?: string;
  reviewNotes?: string;
}) => {
  // Derive "Scheduled" from launch date being in the future, not from status field
  const isScheduled = launchDate ? isFuture(launchDate) : false;

  if (isScheduled) {
    return (
      <span className="inline-block px-2.5 py-0.5 bg-orange-100 text-orange-600 text-xs font-medium rounded-full">
        Scheduled
      </span>
    );
  }

  if (status === 'action_required' && reviewNotes) {
    return <span className="text-xs text-error font-medium">Mod Note: {reviewNotes}</span>;
  }

  if (status === 'under_review') {
    return (
      <span className="inline-block px-2.5 py-0.5 bg-blue-100 text-blue-600 text-xs font-medium rounded-full">
        Under Review
      </span>
    );
  }

  return null;
};

export const ReportsBadge = ({ count }: { count: number }) => (
  <span className="flex items-center gap-1 text-error bg-error/10 px-2 py-0.5 rounded text-xs">
    <Icon name="report" variant="outline" className="w-3.5 h-3.5" />
    {count} {count === 1 ? 'Report' : 'Reports'}
  </span>
);

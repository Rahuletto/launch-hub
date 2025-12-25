import { ReactNode } from 'react';
import { navigateTo } from '@devvit/web/client';
import { useOpenProductModal } from '../context/ModalContext';
import { useLaunchPeriod } from '../context/AppContext';
import { useNavigate } from '../context/RouterContext';
import { formatLaunchDate } from '../utils/formatLaunchDate';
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

  return (
    <div
      className={`bg-bg-elevated p-3 ${noBorder ? '' : 'border border-border-secondary rounded-xl'}`}
    >
      <div className="flex items-start gap-3">
        {/* Logo */}
        <img
          src={product.logo}
          alt={product.title}
          className="w-16 h-16 rounded-lg object-cover flex-shrink-0 bg-bg-tertiary border border-border-secondary"
        />

        {/* Content */}
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          {/* Title Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                onClick={() => openProductModal(product.id)}
                className="font-bold text-sm sm:text-base text-text-primary hover:text-accent cursor-pointer truncate"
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

            {/* Actions */}
            {actions && <div className="flex items-center flex-shrink-0">{actions}</div>}
          </div>

          {/* Description */}
          <p className="text-sm text-text-secondary truncate">{product.description}</p>

          {/* Category + Tags */}
          <div className="flex items-center gap-2 overflow-hidden whitespace-nowrap">
            {product.genre && (
              <span className="flex items-center gap-1 text-xs text-text-tertiary">
                <Icon name="view-grid" variant="outline" className="w-3 h-3 flex-shrink-0" />
                <span className="truncate max-w-[100px]">{product.genre}</span>
              </span>
            )}
            {product.tags?.slice(0, 3).map((tag) => (
              <span key={tag} className="text-xs text-text-tertiary">
                #{tag}
              </span>
            ))}
            {(product.tags?.length ?? 0) > 3 && (
              <span className="text-xs text-text-muted">+{(product.tags?.length ?? 0) - 3}</span>
            )}
          </div>
        </div>
      </div>

      {/* Stats Row */}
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

        {/* Bottom Right Content (Status badges, etc.) */}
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
    className={`p-1 rounded cursor-pointer transition-colors ${
      variant === 'danger'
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
  reviewNotes,
}: {
  status: ProductData['status'];
  reviewNotes?: string;
}) => {
  if (status === 'scheduled') {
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

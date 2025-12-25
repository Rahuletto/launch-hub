import { ReactNode, MouseEvent } from 'react';
import { Icon } from './Icons';

type TagBadgeProps = {
  children: ReactNode;
  variant?: 'default' | 'selected' | 'muted';
  size?: 'sm' | 'md';
  onClick?: ((e: MouseEvent) => void) | undefined;
  className?: string;
};

export const TagBadge = ({
  children,
  variant = 'default',
  size = 'sm',
  onClick,
  className = '',
}: TagBadgeProps) => {
  const baseStyles = 'transition-all flex items-center justify-center gap-1 text-text-muted';

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
  };

  const variantStyles = {
    default: 'text-text-muted',
    selected: 'text-white',
    muted: 'text-text-tertiary',
  };

  const interactiveStyles = onClick ? 'cursor-pointer hover:text-bg-hover' : '';

  return (
    <span
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick(e);
        }
      }}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${interactiveStyles} ${className}`}
    >
      #<span className="truncate max-w-[120px]">{children}</span>
    </span>
  );
};

type CategoryBadgeProps = {
  children: ReactNode;
  onClick?: ((e: MouseEvent) => void) | undefined;
  className?: string;
  title?: string | undefined;
};

export const CategoryBadge = ({ children, onClick, className = '', title }: CategoryBadgeProps) => {
  const baseStyles = 'py-0.5 text-xs flex items-center justify-center text-text-muted gap-1';
  const interactiveStyles = onClick ? 'cursor-pointer hover:text-accent' : '';

  return (
    <span
      onClick={onClick}
      className={`${baseStyles} ${interactiveStyles} ${className}`}
      title={title}
    >
      <Icon name="view-grid" variant="outline" className="w-2.5 h-2.5" />
      <span className="truncate max-w-[120px]">{children}</span>
    </span>
  );
};

type TagListProps = {
  tags: string[];
  maxDisplay?: number;
  variant?: 'default' | 'muted';
  size?: 'sm' | 'md';
  onTagClick?: (tag: string) => void;
};

export const TagList = ({
  tags,
  maxDisplay = 2,
  variant = 'default',
  size = 'sm',
  onTagClick,
}: TagListProps) => {
  if (!tags || tags.length === 0) return null;

  // Deduplicate tags to ensure accurate counts
  const uniqueTags = Array.from(new Set(tags));
  const displayedTags = uniqueTags.slice(0, maxDisplay);
  const remainingCount = uniqueTags.length - maxDisplay;

  return (
    <div className="flex flex-wrap items-center gap-1">
      {displayedTags.map((tag) => (
        <TagBadge
          key={tag}
          variant={variant}
          size={size}
          onClick={onTagClick ? (_e) => onTagClick(tag) : undefined}
        >
          {tag}
        </TagBadge>
      ))}
      {remainingCount > 0 && <span className="text-xs text-text-muted">+{remainingCount}</span>}
    </div>
  );
};

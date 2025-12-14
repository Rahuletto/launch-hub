import { ReactNode, MouseEvent } from 'react';

type TagBadgeProps = {
  children: ReactNode;
  variant?: 'default' | 'selected' | 'muted';
  size?: 'sm' | 'md';
  onClick?: (() => void) | undefined;
  className?: string;
};

export const TagBadge = ({
  children,
  variant = 'default',
  size = 'sm',
  onClick,
  className = '',
}: TagBadgeProps) => {
  const baseStyles = 'rounded-full font-medium transition-colors';

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
  };

  const variantStyles = {
    default: 'bg-bg-tertiary text-text-primary',
    selected: 'bg-accent text-white',
    muted: 'bg-bg-secondary text-text-tertiary',
  };

  const interactiveStyles = onClick ? 'cursor-pointer hover:bg-bg-hover' : '';

  return (
    <span
      onClick={onClick}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${interactiveStyles} ${className}`}
    >
      {children}
    </span>
  );
};

type CategoryBadgeProps = {
  children: ReactNode;
  onClick?: (e: MouseEvent) => void;
  className?: string;
  title?: string;
};

export const CategoryBadge = ({ children, onClick, className = '', title }: CategoryBadgeProps) => {
  const baseStyles = 'px-2 py-0.5 bg-accent/10 text-accent rounded-md text-xs font-medium';
  const interactiveStyles = onClick ? 'cursor-pointer hover:bg-accent/20' : '';

  return (
    <span
      onClick={onClick}
      className={`${baseStyles} ${interactiveStyles} ${className}`}
      title={title}
    >
      {children}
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

  const displayedTags = tags.slice(0, maxDisplay);
  const remainingCount = tags.length - maxDisplay;

  return (
    <div className="flex flex-wrap items-center gap-1">
      {displayedTags.map((tag) => (
        <TagBadge
          key={tag}
          variant={variant}
          size={size}
          onClick={onTagClick ? () => onTagClick(tag) : undefined}
        >
          {tag}
        </TagBadge>
      ))}
      {remainingCount > 0 && <span className="text-xs text-text-muted">+{remainingCount}</span>}
    </div>
  );
};

import { ReactNode, useEffect, useCallback } from 'react';
import { Icon } from './Icons';

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
};

export const Modal = ({ isOpen, onClose, children, title }: ModalProps) => {
  // Handle escape key
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="relative w-full h-full max-w-4xl bg-bg-primary overflow-y-auto animate-in slide-in-from-bottom-4 fade-in duration-300">
        {/* Header with close button */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 bg-bg-primary/95 backdrop-blur-sm border-b border-border-secondary">
          <h2 className="text-lg font-semibold text-text-primary truncate">{title || ''}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer transition-colors"
            aria-label="Close"
          >
            <Icon name="clear" variant="fill" className="w-5 h-5 text-text-tertiary" />
          </button>
        </div>

        {/* Content */}
        <div className="pb-8">{children}</div>
      </div>
    </div>
  );
};

import { ReactNode, useEffect, useCallback, useState } from 'react';
import { Icon } from './Icons';

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  showHeader?: boolean;
};

export const Modal = ({ isOpen, onClose, children, title, showHeader = true }: ModalProps) => {
  const [isClosing, setIsClosing] = useState(false);

  // Handle close with animation
  const handleClose = useCallback(() => {
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 300); // Match animation duration
  }, [onClose]);

  // Handle escape key
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    },
    [handleClose]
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
    <div className="fixed inset-x-0 top-[44px] bottom-0 z-40 flex items-start justify-center">
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/60 ${isClosing ? 'animate-backdrop-out' : 'animate-backdrop-in'}`}
        onClick={handleClose}
      />

      {/* Modal Content */}
      <div
        className={`relative w-full h-full max-w-4xl bg-bg-primary overflow-y-auto ${isClosing ? 'animate-slide-down' : 'animate-slide-up'}`}
      >
        {/* Close button - always visible at top right */}
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 z-20 p-2 hover:bg-bg-hover rounded-lg cursor-pointer transition-colors"
          aria-label="Close"
        >
          <Icon name="clear" variant="fill" className="w-5 h-5 text-text-tertiary" />
        </button>

        {/* Optional Header */}
        {showHeader && title && (
          <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 bg-bg-primary/95 backdrop-blur-sm border-b border-border-secondary">
            <h2 className="text-lg font-semibold text-text-primary truncate">{title}</h2>
            <div className="w-9" /> {/* Spacer for close button */}
          </div>
        )}

        {/* Content */}
        <div className="pb-8">{children}</div>
      </div>
    </div>
  );
};

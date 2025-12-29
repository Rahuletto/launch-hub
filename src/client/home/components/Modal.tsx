import { ReactNode, useEffect, useCallback, useState } from 'react';
import { IoClose } from 'react-icons/io5';

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  showHeader?: boolean;
};

export const Modal = ({ isOpen, onClose, children, title, showHeader = true }: ModalProps) => {
  const [isClosing, setIsClosing] = useState(false);

  const handleClose = useCallback(() => {
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 300);
  }, [onClose]);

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
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-x-0 top-[34px] bottom-0 z-40 flex items-start justify-center">
      <div
        className={`absolute inset-0 bg-black/60 ${isClosing ? 'animate-backdrop-out' : 'animate-backdrop-in'}`}
        onClick={handleClose}
      />

      <div
        className={`relative w-full h-full max-w-4xl bg-bg-primary overflow-y-auto ${isClosing ? 'animate-slide-down' : 'animate-slide-up'}`}
      >
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 z-20 cursor-pointer transition-colors"
          aria-label="Close"
        >
          <IoClose className="w-6 h-6 text-text-primary" />
        </button>

        {showHeader && title && (
          <div className="sticky top-2 z-10 flex items-center justify-between px-4 bg-bg-primary/95 backdrop-blur-sm border-b border-border-secondary">
            <h2 className="text-lg font-semibold text-text-primary truncate">{title}</h2>
            <div className="w-9" />
          </div>
        )}

        <div className="">{children}</div>
      </div>
    </div>
  );
};

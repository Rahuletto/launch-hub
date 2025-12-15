import { ReactNode } from 'react';
import { Icon } from './Icons';

type ConfirmDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string | ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning';
  loading?: boolean;
};

export const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Delete',
  cancelText = 'Cancel',
  variant = 'danger',
  loading = false,
}: ConfirmDialogProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div
        className={`bg-bg-elevated rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200 ${
          variant === 'danger' ? 'border-2 border-error/50' : 'border border-border-secondary'
        }`}
      >
        <div className="p-5">
          <div className="flex items-start gap-4">
            <div
              className={`p-2.5 rounded-full flex-shrink-0 ${
                variant === 'danger' ? 'bg-red-500/20' : 'bg-warning/10'
              }`}
            >
              <Icon
                name="report"
                variant="fill"
                className={`w-6 h-6 ${variant === 'danger' ? 'text-error' : 'text-warning'}`}
              />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-text-primary">{title}</h3>
              <div className="mt-2 text-sm text-text-secondary">{message}</div>
            </div>
            <button
              onClick={onClose}
              disabled={loading}
              className="p-1 hover:bg-bg-hover rounded-lg cursor-pointer transition-colors flex-shrink-0 disabled:opacity-50"
              aria-label="Close"
            >
              <Icon name="clear" variant="fill" className="w-5 h-5 text-text-tertiary" />
            </button>
          </div>
        </div>
        <div className="flex gap-3 p-5 pt-0">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-4 py-2 border border-border-primary text-text-secondary font-medium rounded-full cursor-pointer hover:bg-bg-hover transition-colors disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 px-4 py-2 font-medium rounded-full cursor-pointer transition-colors disabled:opacity-50 ${
              variant === 'danger'
                ? 'bg-error text-white hover:bg-error/90'
                : 'bg-warning text-black hover:bg-warning/90'
            }`}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                Processing...
              </span>
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

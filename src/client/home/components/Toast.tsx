import { useToast, Toast as ToastType } from '../context/ToastContext';
import { Icon } from './Icons';
import { HiCheckCircle, HiExclamationCircle, HiInformationCircle } from 'react-icons/hi';

const ToastItem = ({ toast, onRemove }: { toast: ToastType; onRemove: (id: string) => void }) => {
  const typeStyles = {
    success: 'bg-gray-10  border-success/30 text-success',
    error: 'bg-gray-10 border-error/30 text-error',
    warning: 'bg-gray-10 border-warning/30 text-warning',
    info: 'bg-gray-10 border-info/30 text-info',
  };

  const renderIcon = () => {
    switch (toast.type) {
      case 'success':
        return <HiCheckCircle className="w-5 h-5 flex-shrink-0" />;
      case 'error':
        return <Icon name="clear" variant="fill" className="w-5 h-5 flex-shrink-0" />;
      case 'warning':
        return <HiExclamationCircle className="w-5 h-5 flex-shrink-0" />;
      case 'info':
        return <HiInformationCircle className="w-5 h-5 flex-shrink-0" />;
    }
  };

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-sm shadow-lg animate-slide-in ${typeStyles[toast.type]}`}
    >
      {renderIcon()}
      <p className="text-sm font-medium flex-1">{toast.message}</p>
      <button
        onClick={() => onRemove(toast.id)}
        className="p-1 hover:bg-black/10 rounded-lg cursor-pointer transition-colors"
        aria-label="Dismiss"
      >
        <Icon name="clear" variant="fill" className="w-4 h-4" />
      </button>
    </div>
  );
};

export const ToastContainer = () => {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
      ))}
    </div>
  );
};

import { showToast as devvitShowToast } from '@devvit/web/client';

type ToastType = 'success' | 'error' | 'warning' | 'info';

export const showToast = (message: string, type: ToastType = 'success') => {
  const appearance = type === 'success' ? 'success' : 'neutral';

  try {
    if (typeof devvitShowToast === 'function') {
      devvitShowToast({
        text: message,
        appearance,
      });
    }
  } catch (error) {}
};

export const useShowToast = () => showToast;

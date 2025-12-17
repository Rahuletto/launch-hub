import { showToast as devvitShowToast } from '@devvit/web/client';

type ToastType = 'success' | 'error' | 'warning' | 'info';

/**
 * Helper function to show a toast using Reddit's built-in toast system.
 * Maps our app's toast types to Reddit's appearance types.
 */
export const showToast = (message: string, type: ToastType = 'success') => {
  const appearance = type === 'success' ? 'success' : 'neutral';

  console.log('[Toast] Attempting to show toast:', { message, appearance });
  console.log('[Toast] devvitShowToast function:', typeof devvitShowToast);

  try {
    if (typeof devvitShowToast === 'function') {
      devvitShowToast({
        text: message,
        appearance,
      });
      console.log('[Toast] Toast called successfully');
    } else {
      console.error('[Toast] devvitShowToast is not a function:', devvitShowToast);
    }
  } catch (error) {
    console.error('[Toast] Failed to show toast:', error);
  }
};

/**
 * Hook-style export for compatibility with existing code.
 * Returns the showToast function directly.
 */
export const useShowToast = () => showToast;

import { createContext, useContext, useState, useCallback, useRef, ReactNode } from 'react';

type ModalState =
  | { type: 'none' }
  | { type: 'product'; productId: string }
  | { type: 'submit'; editProductId?: string };

type ProductUpdateCallback = () => void;

type ModalContextValue = {
  modalState: ModalState;
  openProductModal: (productId: string) => void;
  openSubmitModal: (editProductId?: string) => void;
  closeModal: () => void;
  isModalOpen: boolean;
  subscribeToProductUpdates: (callback: ProductUpdateCallback) => () => void;
  notifyProductUpdated: () => void;
};

const ModalContext = createContext<ModalContextValue | null>(null);

type ModalProviderProps = {
  children: ReactNode;
};

export const ModalProvider = ({ children }: ModalProviderProps) => {
  const [modalState, setModalState] = useState<ModalState>({ type: 'none' });
  const updateCallbacksRef = useRef<Set<ProductUpdateCallback>>(new Set());

  const openProductModal = useCallback((productId: string) => {
    setModalState({ type: 'product', productId });
  }, []);

  const openSubmitModal = useCallback((editProductId?: string) => {
    setModalState({ type: 'submit', ...(editProductId && { editProductId }) });
  }, []);

  const closeModal = useCallback(() => {
    setModalState({ type: 'none' });
  }, []);

  const subscribeToProductUpdates = useCallback((callback: ProductUpdateCallback) => {
    updateCallbacksRef.current.add(callback);
    return () => {
      updateCallbacksRef.current.delete(callback);
    };
  }, []);

  const notifyProductUpdated = useCallback(() => {
    updateCallbacksRef.current.forEach((callback) => callback());
  }, []);

  const isModalOpen = modalState.type !== 'none';

  return (
    <ModalContext.Provider
      value={{
        modalState,
        openProductModal,
        openSubmitModal,
        closeModal,
        isModalOpen,
        subscribeToProductUpdates,
        notifyProductUpdated,
      }}
    >
      {children}
    </ModalContext.Provider>
  );
};

// No-op fallback functions for when context isn't available
const noopOpenProduct = (_productId: string) => {
  console.warn('openProductModal called outside ModalProvider');
};
const noopOpenSubmit = (_editProductId?: string) => {
  console.warn('openSubmitModal called outside ModalProvider');
};
const noopClose = () => {
  console.warn('closeModal called outside ModalProvider');
};
const noopSubscribe = (_callback: ProductUpdateCallback) => () => {};
const noopNotify = () => {};

export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) {
    // Return safe fallback instead of throwing
    return {
      modalState: { type: 'none' } as ModalState,
      openProductModal: noopOpenProduct,
      openSubmitModal: noopOpenSubmit,
      closeModal: noopClose,
      isModalOpen: false,
      subscribeToProductUpdates: noopSubscribe,
      notifyProductUpdated: noopNotify,
    };
  }
  return context;
};

export const useOpenProductModal = () => {
  const { openProductModal } = useModal();
  return openProductModal;
};

export const useOpenSubmitModal = () => {
  const { openSubmitModal } = useModal();
  return openSubmitModal;
};

export const useCloseModal = () => {
  const { closeModal } = useModal();
  return closeModal;
};

export const useProductUpdateSubscription = (callback: ProductUpdateCallback) => {
  const { subscribeToProductUpdates } = useModal();
  return { subscribe: () => subscribeToProductUpdates(callback) };
};

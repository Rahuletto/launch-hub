import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

type ModalState =
  | { type: 'none' }
  | { type: 'product'; productId: string }
  | { type: 'submit'; editProductId?: string };

type ModalContextValue = {
  modalState: ModalState;
  openProductModal: (productId: string) => void;
  openSubmitModal: (editProductId?: string) => void;
  closeModal: () => void;
  isModalOpen: boolean;
};

const ModalContext = createContext<ModalContextValue | null>(null);

type ModalProviderProps = {
  children: ReactNode;
};

export const ModalProvider = ({ children }: ModalProviderProps) => {
  const [modalState, setModalState] = useState<ModalState>({ type: 'none' });

  const openProductModal = useCallback((productId: string) => {
    setModalState({ type: 'product', productId });
  }, []);

  const openSubmitModal = useCallback((editProductId?: string) => {
    setModalState({ type: 'submit', ...(editProductId && { editProductId }) });
  }, []);

  const closeModal = useCallback(() => {
    setModalState({ type: 'none' });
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

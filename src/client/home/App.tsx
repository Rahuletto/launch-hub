import { ReactNode, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { Modal } from './components/Modal';
import { ToastContainer } from './components/Toast';
import { AppProvider, useApp, useLaunchPeriod } from './context/AppContext';
import { DatePickerProvider } from './context/DatePickerContext';
import { RouterProvider, useRoute } from './context/RouterContext';
import { ProductProvider } from './context/ProductContext';
import { ModalProvider, useModal } from './context/ModalContext';
import { ToastProvider } from './context/ToastContext';
import { Router } from './Router';
import { Product } from './pages/Product';
import { Submit } from './pages/Submit';

// Renders the appropriate modal based on modal state
const ModalRenderer = () => {
  const { modalState, closeModal } = useModal();

  if (modalState.type === 'none') return null;

  if (modalState.type === 'product') {
    return (
      <Modal isOpen onClose={closeModal}>
        <Product id={modalState.productId} />
      </Modal>
    );
  }

  if (modalState.type === 'submit') {
    return (
      <Modal
        isOpen
        onClose={closeModal}
        title={modalState.editProductId ? 'Edit Product' : 'Submit a Product'}
      >
        <Submit editProductId={modalState.editProductId} onSuccess={closeModal} />
      </Modal>
    );
  }

  return null;
};

const AppContent = () => {
  return (
    <>
      <Header />
      <RouteChangeListener />
      <Router />
      <ModalRenderer />
      <ToastContainer />
    </>
  );
};

// Closes modal when route changes
const RouteChangeListener = () => {
  const route = useRoute();
  const { closeModal, isModalOpen } = useModal();
  const prevRoute = useRef(route);

  useEffect(() => {
    // If route changed and we have an open modal, close it
    // We compare route.page and params to detect actual navigation
    if (JSON.stringify(route) !== JSON.stringify(prevRoute.current)) {
      if (isModalOpen) {
        closeModal();
      }
      prevRoute.current = route;
    }
  }, [route, closeModal, isModalOpen]);

  return null;
};

// Wrapper to pass launchPeriod to DatePickerProvider - only renders when data is loaded
const DatePickerWrapper = ({ children }: { children: ReactNode }) => {
  const { loading, error } = useApp();
  const launchPeriod = useLaunchPeriod();

  // Show loading state while app data is being fetched
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin w-8 h-8 border-4 border-accent border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-accent">{error}</p>
      </div>
    );
  }

  // Default view mode based on launch period setting
  const initialViewMode = launchPeriod === 'daily' ? 'daily' : 'weekly';

  return <DatePickerProvider initialViewMode={initialViewMode}>{children}</DatePickerProvider>;
};

export const App = () => {
  return (
    <AppProvider>
      <ToastProvider>
        <DatePickerWrapper>
          <RouterProvider>
            <ProductProvider>
              <ModalProvider>
                <AppContent />
              </ModalProvider>
            </ProductProvider>
          </RouterProvider>
        </DatePickerWrapper>
      </ToastProvider>
    </AppProvider>
  );
};

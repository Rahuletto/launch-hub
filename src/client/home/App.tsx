import { ReactNode, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { Modal } from './components/Modal';
import { AppProvider, useApp, useLaunchPeriod } from './context/AppContext';
import { DatePickerProvider } from './context/DatePickerContext';
import { RouterProvider, useRoute, Route } from './context/RouterContext';
import { ProductProvider } from './context/ProductContext';
import { ModalProvider, useModal } from './context/ModalContext';
import { Router } from './Router';
import { Product } from './pages/Product';
import { Submit } from './pages/Submit';

const ModalRenderer = () => {
  const { modalState, closeModal, notifyProductUpdated } = useModal();

  if (modalState.type === 'none') return null;

  if (modalState.type === 'product') {
    return (
      <Modal isOpen onClose={closeModal} showHeader={false}>
        <Product id={modalState.productId} />
      </Modal>
    );
  }

  if (modalState.type === 'submit') {
    const handleSuccess = () => {
      notifyProductUpdated();
      closeModal();
    };
    return (
      <Modal isOpen onClose={closeModal} showHeader={false}>
        <Submit editProductId={modalState.editProductId} onSuccess={handleSuccess} />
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
    </>
  );
};

const RouteChangeListener = () => {
  const route = useRoute();
  const { closeModal, isModalOpen } = useModal();
  const prevRoute = useRef(route);

  useEffect(() => {
    if (JSON.stringify(route) !== JSON.stringify(prevRoute.current)) {
      if (isModalOpen) {
        closeModal();
      }
      prevRoute.current = route;
    }
  }, [route, closeModal, isModalOpen]);

  return null;
};

const DatePickerWrapper = ({ children }: { children: ReactNode }) => {
  const { loading, error } = useApp();
  const launchPeriod = useLaunchPeriod();

  if (loading) {
    return (
      <div className="flex bg-accent items-center justify-center min-h-screen">
        <div className="animate-spin w-8 h-8 border-4 border-white border-t-transparent rounded-full" />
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

  const initialViewMode = launchPeriod === 'daily' ? 'daily' : 'weekly';

  return <DatePickerProvider initialViewMode={initialViewMode}>{children}</DatePickerProvider>;
};

type AppProps = {
  defaultRoute?: Route | undefined;
};

export const App = ({ defaultRoute }: AppProps) => {
  return (
    <AppProvider>
      <DatePickerWrapper>
        <RouterProvider defaultRoute={defaultRoute}>
          <ProductProvider>
            <ModalProvider>
              <AppContent />
            </ModalProvider>
          </ProductProvider>
        </RouterProvider>
      </DatePickerWrapper>
    </AppProvider>
  );
};

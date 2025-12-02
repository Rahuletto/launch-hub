import { Header } from './components/Header';
import { AppProvider, useApp } from './context/AppContext';
import { DatePickerProvider } from './context/DatePickerContext';
import { RouterProvider } from './context/RouterContext';
import { ProductProvider } from './context/ProductContext';
import { Router } from './Router';

const AppContent = () => {
  const { loading, error } = useApp();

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

  return (
    <>
      <Header />
      <Router />
    </>
  );
};

export const App = () => {
  return (
    <AppProvider>
      <DatePickerProvider>
        <RouterProvider>
          <ProductProvider>
            <AppContent />
          </ProductProvider>
        </RouterProvider>
      </DatePickerProvider>
    </AppProvider>
  );
};

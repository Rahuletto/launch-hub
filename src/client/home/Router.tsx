import { useRoute } from './context/RouterContext';
import { Home } from './pages/Home';
import { Product } from './pages/Product';
import { Submit } from './pages/Submit';

export const Router = () => {
  const route = useRoute();

  switch (route.page) {
    case 'submit':
      return <Submit />;
    case 'product':
      return <Product id={route.id} />;
    case 'home':
    default:
      return <Home />;
  }
};

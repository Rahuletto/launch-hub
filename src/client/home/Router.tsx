import { useRoute } from './context/RouterContext';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Product } from './pages/Product';

export const Router = () => {
  const route = useRoute();

  switch (route.page) {
    case 'product':
      return (
        <Layout showBack>
          <Product id={route.id} />
        </Layout>
      );
    case 'home':
    default:
      return <Home />;
  }
};

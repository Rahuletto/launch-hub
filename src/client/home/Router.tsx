import { useRoute } from './context/RouterContext';
import { Home } from './pages/Home';
import { Product } from './pages/Product';
import { Submit } from './pages/Submit';
import { Account } from './pages/Account';
import { ModSettings } from './pages/ModSettings';
import { Explore } from './pages/Explore';

export const Router = () => {
  const route = useRoute();

  switch (route.page) {
    case 'submit':
      return <Submit editProductId={route.editProductId} />;
    case 'product':
      return <Product id={route.id} />;
    case 'account':
      return <Account username={route.username} />;
    case 'mod':
      return <ModSettings />;
    case 'explore':
      return <Explore />;
    case 'home':
    default:
      return <Home />;
  }
};

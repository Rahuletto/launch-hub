import { useRoute } from './context/RouterContext';
import { Home } from './pages/Home';
import { Product } from './pages/Product';
import { Submit } from './pages/Submit';
import { Account } from './pages/Account';
import { ModSettings } from './pages/ModSettings';
import { Explore } from './pages/Explore';
import { Terms } from './pages/Terms';
import { Privacy } from './pages/Privacy';

export const Router = () => {
  const route = useRoute();

  switch (route.page) {
    case 'submit':
      return <Submit editProductId={route.page === 'submit' ? route.editProductId : undefined} />;
    case 'product':
      return <Product id={route.id} />;
    case 'account':
      return <Account username={route.username} />;
    case 'mod':
      return <ModSettings />;
    case 'explore':
      return (
        <Explore initialCategory={route.category} initialTag={route.tag} initialTab={route.tab} />
      );
    case 'terms':
      return <Terms />;
    case 'privacy':
      return <Privacy />;
    case 'home':
    default:
      return <Home />;
  }
};

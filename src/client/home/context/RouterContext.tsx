import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';

export type Route =
  | { page: 'home' }
  | { page: 'product'; id: string }
  | { page: 'submit'; editProductId?: string }
  | { page: 'account'; username: string }
  | { page: 'mod' }
  | { page: 'explore' }
  | { page: 'browse'; type: 'category' | 'tag'; value: string };

type RouterContextValue = {
  route: Route;
  navigate: (path: string) => void;
};

const RouterContext = createContext<RouterContextValue | null>(null);

const parseHash = (): Route => {
  const hash = window.location.hash.slice(1);
  if (!hash || hash === '/') return { page: 'home' };

  if (hash === '/submit') {
    return { page: 'submit' };
  }

  if (hash === '/explore') {
    return { page: 'explore' };
  }

  if (hash === '/mod') {
    return { page: 'mod' };
  }

  
  const editMatch = hash.match(/^\/submit\/(.+)$/);
  if (editMatch) {
    return { page: 'submit', editProductId: editMatch[1]! };
  }

  
  const productMatch = hash.match(/^\/product\/(.+)$/);
  if (productMatch) {
    return { page: 'product', id: productMatch[1]! };
  }

  
  const accountMatch = hash.match(/^\/account\/(.+)$/);
  if (accountMatch) {
    return { page: 'account', username: accountMatch[1]! };
  }

  // Browse routes: /browse/category/:value or /browse/tag/:value
  const browseMatch = hash.match(/^\/browse\/(category|tag)\/(.+)$/);
  if (browseMatch) {
    return { page: 'browse', type: browseMatch[1] as 'category' | 'tag', value: browseMatch[2]! };
  }

  return { page: 'home' };
};

type RouterProviderProps = {
  children: ReactNode;
};

export const RouterProvider = ({ children }: RouterProviderProps) => {
  const [route, setRoute] = useState<Route>(parseHash);

  useEffect(() => {
    const handleHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((path: string) => {
    window.location.hash = path;
  }, []);

  return <RouterContext.Provider value={{ route, navigate }}>{children}</RouterContext.Provider>;
};

export const useRoute = () => {
  const context = useContext(RouterContext);
  if (!context) throw new Error('useRoute must be used within RouterProvider');
  return context.route;
};

export const useNavigate = () => {
  const context = useContext(RouterContext);
  if (!context) throw new Error('useNavigate must be used within RouterProvider');
  return context.navigate;
};

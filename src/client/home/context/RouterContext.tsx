import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useRef,
} from 'react';

export type Route =
  | { page: 'home' }
  | { page: 'product'; id: string }
  | { page: 'submit'; editProductId?: string }
  | { page: 'account'; username: string }
  | { page: 'mod' }
  | { page: 'mod-listings'; type: 'category' | 'tag'; value: string }
  | { page: 'explore' }
  | { page: 'browse'; type: 'category' | 'tag'; value: string };

type HistoryEntry = {
  route: Route;
  scrollPosition: number;
};

type RouterContextValue = {
  route: Route;
  navigate: (path: string) => void;
  goBack: () => void;
  canGoBack: boolean;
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

  const browseMatch = hash.match(/^\/browse\/(category|tag)\/(.+)$/);
  if (browseMatch) {
    return { page: 'browse', type: browseMatch[1] as 'category' | 'tag', value: browseMatch[2]! };
  }

  const modListingsMatch = hash.match(/^\/mod-listings\/(category|tag)\/(.+)$/);
  if (modListingsMatch) {
    return {
      page: 'mod-listings',
      type: modListingsMatch[1] as 'category' | 'tag',
      value: modListingsMatch[2]!,
    };
  }

  return { page: 'home' };
};

const routeToPath = (route: Route): string => {
  switch (route.page) {
    case 'home':
      return '/';
    case 'product':
      return `/product/${route.id}`;
    case 'submit':
      return route.editProductId ? `/submit/${route.editProductId}` : '/submit';
    case 'account':
      return `/account/${route.username}`;
    case 'mod':
      return '/mod';
    case 'mod-listings':
      return `/mod-listings/${route.type}/${route.value}`;
    case 'explore':
      return '/explore';
    case 'browse':
      return `/browse/${route.type}/${route.value}`;
    default:
      return '/';
  }
};

type RouterProviderProps = {
  children: ReactNode;
};

export const RouterProvider = ({ children }: RouterProviderProps) => {
  const [route, setRoute] = useState<Route>(parseHash);
  const historyStack = useRef<HistoryEntry[]>([]);
  const isNavigatingBack = useRef(false);
  const pendingScrollPosition = useRef<number | null>(null);

  useEffect(() => {
    const handleHashChange = () => {
      if (!isNavigatingBack.current) {
        const currentScrollPosition = window.scrollY;
        if (historyStack.current.length > 0 || route.page !== 'home') {
          historyStack.current.push({
            route,
            scrollPosition: currentScrollPosition,
          });
        }
      }
      isNavigatingBack.current = false;
      setRoute(parseHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [route]);

  useEffect(() => {
    if (pendingScrollPosition.current !== null) {
      const scrollTo = pendingScrollPosition.current;
      pendingScrollPosition.current = null;
      requestAnimationFrame(() => {
        window.scrollTo(0, scrollTo);
      });
    }
  }, [route]);

  const navigate = useCallback(
    (path: string) => {
      const currentScrollPosition = window.scrollY;
      historyStack.current.push({
        route,
        scrollPosition: currentScrollPosition,
      });
      window.location.hash = path;
    },
    [route]
  );

  const goBack = useCallback(() => {
    const previousEntry = historyStack.current.pop();
    if (previousEntry) {
      isNavigatingBack.current = true;
      pendingScrollPosition.current = previousEntry.scrollPosition;
      window.location.hash = routeToPath(previousEntry.route);
    } else {
      isNavigatingBack.current = true;
      window.location.hash = '/';
    }
  }, []);

  const canGoBack = historyStack.current.length > 0;

  return (
    <RouterContext.Provider value={{ route, navigate, goBack, canGoBack }}>
      {children}
    </RouterContext.Provider>
  );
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

export const useGoBack = () => {
  const context = useContext(RouterContext);
  if (!context) throw new Error('useGoBack must be used within RouterProvider');
  return { goBack: context.goBack, canGoBack: context.canGoBack };
};

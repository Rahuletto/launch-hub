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
  | { page: 'explore'; category?: string; tag?: string; tab?: 'home' | 'categories' | 'launches' }
  | { page: 'terms' }
  | { page: 'privacy' };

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

  // Handle /explore with optional query params
  if (hash.startsWith('/explore')) {
    const exploreRoute: Route = { page: 'explore' };
    const queryStart = hash.indexOf('?');
    if (queryStart !== -1) {
      const params = new URLSearchParams(hash.slice(queryStart));
      const category = params.get('category');
      const tag = params.get('tag');
      const tab = params.get('tab');
      if (category) exploreRoute.category = decodeURIComponent(category);
      if (tag) exploreRoute.tag = decodeURIComponent(tag);
      if (tab === 'home' || tab === 'categories' || tab === 'launches') {
        exploreRoute.tab = tab;
      }
    }
    return exploreRoute;
  }

  if (hash === '/mod') {
    return { page: 'mod' };
  }

  if (hash === '/terms') {
    return { page: 'terms' };
  }

  if (hash === '/privacy') {
    return { page: 'privacy' };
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

  // Legacy browse URLs - redirect to explore with filters
  const browseMatch = hash.match(/^\/browse\/(category|tag)\/(.+)$/);
  if (browseMatch) {
    const type = browseMatch[1] as 'category' | 'tag';
    const value = browseMatch[2]!;
    if (type === 'category') {
      return { page: 'explore', category: decodeURIComponent(value) };
    } else {
      return { page: 'explore', tag: decodeURIComponent(value) };
    }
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
    case 'explore': {
      const params = new URLSearchParams();
      if (route.category) params.set('category', route.category);
      if (route.tag) params.set('tag', route.tag);
      if (route.tab) params.set('tab', route.tab);
      const query = params.toString();
      return query ? `/explore?${query}` : '/explore';
    }
    case 'terms':
      return '/terms';
    case 'privacy':
      return '/privacy';
    default:
      return '/';
  }
};

type RouterProviderProps = {
  children: ReactNode;
  defaultRoute?: Route | undefined;
};

export const RouterProvider = ({ children, defaultRoute }: RouterProviderProps) => {
  // Use defaultRoute if hash is empty/root, otherwise parse hash
  const getInitialRoute = (): Route => {
    const hash = window.location.hash.slice(1);
    if ((!hash || hash === '/') && defaultRoute) {
      // Set the hash to match the default route without triggering navigation
      window.history.replaceState(null, '', '#' + routeToPath(defaultRoute));
      return defaultRoute;
    }
    return parseHash();
  };

  const [route, setRoute] = useState<Route>(getInitialRoute);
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

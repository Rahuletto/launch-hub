import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';
import { InitResponse } from '../../../shared/types/api';

type AppData = {
  postId: string;
  username: string;
  userId: string;
  userAvatar: string | null;
  subredditName: string;
  subredditId: string;
  isMod: boolean;
  isAdmin: boolean;
};

type AppContextValue = {
  data: AppData | null;
  loading: boolean;
  error: string | null;
};

const AppContext = createContext<AppContextValue | null>(null);

type AppProviderProps = {
  children: ReactNode;
};

export const AppProvider = ({ children }: AppProviderProps) => {
  const [data, setData] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchInit = async () => {
      try {
        const res = await fetch('/api/init');
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.message || 'Failed to initialize');
        }
        const json: InitResponse = await res.json();
        console.log(json);
        setData({
          postId: json.postId,
          username: json.username,
          userId: json.username,
          userAvatar: json.userAvatar,
          subredditName: json.subredditName,
          subredditId: json.subredditId,
          isMod: json.isMod,
          isAdmin: json.isAdmin,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    void fetchInit();
  }, []);

  return (
    <AppContext.Provider value={{ data, loading, error }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};

export const useUser = () => {
  const { data } = useApp();
  return data
    ? { username: data.username, userId: data.userId, avatar: data.userAvatar }
    : null;
};

export const usePostId = () => {
  const { data } = useApp();
  return data?.postId ?? null;
};

export const useSubreddit = () => {
  const { data } = useApp();
  return data?.subredditName ?? null;
};

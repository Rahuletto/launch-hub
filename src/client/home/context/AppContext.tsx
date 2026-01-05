import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  InitResponse,
  LaunchPeriod,
  SubredditSettings,
  DEFAULT_RULES,
} from '../../../shared/types/api';

type PostSettingsResponse = {
  postId: string;
  subredditName: string;
  title: string;
  launchPeriod: LaunchPeriod;
  enabledCategories: string[] | null;
  enabledTags: string[] | null;
  effectiveCategories: string[];
  effectiveTags: string[];
  allCategories: string[];
  allTags: string[];
  postCreatedAt: string;
};

type AppData = {
  postId: string;
  username: string;
  userId: string;
  userAvatar: string | null;
  subredditName: string;
  subredditId: string;
  isMod: boolean;
  isAdmin: boolean;
  launchPeriod: LaunchPeriod;
  postTitle: string;
  effectiveCategories: string[];
  effectiveTags: string[];
  allCategories: string[];
  allTags: string[];
  enabledCategories: string[] | null;
  enabledTags: string[] | null;
  postCreatedAt: string;
  rules: string[];
};

type AppContextValue = {
  data: AppData | null;
  loading: boolean;
  error: string | null;
  refetchSettings: () => Promise<void>;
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
        const [initRes, settingsRes, subredditSettingsRes] = await Promise.all([
          fetch('/api/init'),
          fetch('/api/post-settings'),
          fetch('/api/settings'),
        ]);

        if (!initRes.ok) {
          const err = await initRes.json();
          throw new Error(err.message || 'Failed to initialize');
        }

        const initJson: InitResponse = await initRes.json();

        let postSettings: PostSettingsResponse = {
          postId: initJson.postId,
          subredditName: initJson.subredditName,
          title: 'launchhub',
          launchPeriod: 'weekly',
          enabledCategories: null,
          enabledTags: null,
          effectiveCategories: [],
          effectiveTags: [],
          allCategories: [],
          allTags: [],
          postCreatedAt: new Date().toISOString(),
        };

        if (settingsRes.ok) {
          postSettings = await settingsRes.json();
        }

        let subredditSettings: SubredditSettings | null = null;
        if (subredditSettingsRes.ok) {
          subredditSettings = await subredditSettingsRes.json();
        }

        setData({
          postId: initJson.postId,
          username: initJson.username,
          userId: initJson.username,
          userAvatar: initJson.userAvatar,
          subredditName: initJson.subredditName,
          subredditId: initJson.subredditId,
          isMod: initJson.isMod,
          isAdmin: initJson.isAdmin,
          launchPeriod: postSettings.launchPeriod,
          postTitle: postSettings.title,
          effectiveCategories: postSettings.effectiveCategories,
          effectiveTags: postSettings.effectiveTags,
          allCategories:
            postSettings.allCategories?.length > 0
              ? postSettings.allCategories
              : (subredditSettings?.categories ?? []),
          allTags:
            postSettings.allTags?.length > 0
              ? postSettings.allTags
              : (subredditSettings?.tags ?? []),
          enabledCategories: postSettings.enabledCategories,
          enabledTags: postSettings.enabledTags,
          postCreatedAt: postSettings.postCreatedAt,
          rules: subredditSettings?.rules ?? DEFAULT_RULES,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    void fetchInit();
  }, []);

  const refetchSettings = async () => {
    try {
      const settingsRes = await fetch('/api/post-settings');
      if (settingsRes.ok) {
        const postSettings: PostSettingsResponse = await settingsRes.json();
        setData((prev) =>
          prev
            ? {
              ...prev,
              launchPeriod: postSettings.launchPeriod,
              postTitle: postSettings.title,
              effectiveCategories: postSettings.effectiveCategories,
              effectiveTags: postSettings.effectiveTags,
              allCategories:
                postSettings.allCategories?.length > 0
                  ? postSettings.allCategories
                  : prev.allCategories,
              allTags: postSettings.allTags?.length > 0 ? postSettings.allTags : prev.allTags,
              enabledCategories: postSettings.enabledCategories,
              enabledTags: postSettings.enabledTags,
            }
            : null
        );
      }
    } catch (err) { }
  };

  return (
    <AppContext.Provider value={{ data, loading, error, refetchSettings }}>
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
  return data ? { username: data.username, userId: data.userId, avatar: data.userAvatar } : null;
};

export const usePostId = () => {
  const { data } = useApp();
  return data?.postId ?? null;
};

export const useSubreddit = () => {
  const { data } = useApp();
  return data?.subredditName ?? null;
};

export const useLaunchPeriod = (): LaunchPeriod | null => {
  const { data } = useApp();
  return data?.launchPeriod ?? null;
};

export const useCategories = () => {
  const { data } = useApp();
  const rawAll = data?.allCategories ?? [];
  const rawEffective = data?.effectiveCategories ?? [];

  // Ensure "General" is always included and at the front for 'all'
  const hasGeneralAll = rawAll.some((c) => c.toLowerCase() === 'general');
  const allWithGeneral = hasGeneralAll
    ? ['General', ...rawAll.filter((c) => c.toLowerCase() !== 'general')]
    : ['General', ...rawAll];

  // Ensure "General" is always included in 'effective'
  const hasGeneralEffective = rawEffective.some((c) => c.toLowerCase() === 'general');
  const effectiveWithGeneral = hasGeneralEffective
    ? ['General', ...rawEffective.filter((c) => c.toLowerCase() !== 'general')]
    : ['General', ...rawEffective];

  return {
    effective: effectiveWithGeneral,
    all: allWithGeneral,
    enabled: data?.enabledCategories,
  };
};

export const useTags = () => {
  const { data } = useApp();
  return {
    effective: data?.effectiveTags ?? [],
    all: data?.allTags ?? [],
    enabled: data?.enabledTags,
  };
};

export const usePostTitle = () => {
  const { data } = useApp();
  return data?.postTitle ?? 'launchhub';
};

export const usePostCreatedAt = () => {
  const { data } = useApp();
  return data?.postCreatedAt ?? new Date().toISOString();
};

export const useRules = () => {
  const { data } = useApp();
  return data?.rules ?? DEFAULT_RULES;
};

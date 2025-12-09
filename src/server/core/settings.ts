import { SubredditSettings, DEFAULT_RULES } from '../../shared/types/api';
import { redis } from '@devvit/web/server';

const SETTINGS_KEY_PREFIX = 'settings:';

const getSettingsKey = (subredditName: string): string => `${SETTINGS_KEY_PREFIX}${subredditName}`;

const getDefaultSettings = (subredditName: string): SubredditSettings => ({
  subredditName,
  rules: null,
  categories: [
    'General',
    'Productivity',
    'Developer Tools',
    'Design',
    'AI/ML',
    'SaaS',
    'Mobile',
    'Gaming',
    'Education',
    'Other',
  ],
  tags: ['Free', 'Freemium', 'Paid', 'Open Source', 'Beta', 'New'],
  admins: [],
  updatedAt: new Date().toISOString(),
});

export const getSubredditSettings = async (subredditName: string): Promise<SubredditSettings> => {
  const settingsKey = getSettingsKey(subredditName);
  const settingsJson = await redis.get(settingsKey);

  const defaults = getDefaultSettings(subredditName);

  if (!settingsJson) {
    return defaults;
  }

  const stored = JSON.parse(settingsJson) as Partial<SubredditSettings>;

  return {
    ...defaults,
    ...stored,
    categories: stored.categories ?? defaults.categories,
    tags: stored.tags ?? defaults.tags,
    subredditName,
  };
};

export const getEffectiveRules = async (subredditName: string): Promise<string[]> => {
  const settings = await getSubredditSettings(subredditName);
  return settings.rules ?? DEFAULT_RULES;
};

export const updateSubredditSettings = async (
  subredditName: string,
  updates: Partial<Omit<SubredditSettings, 'subredditName' | 'updatedAt'>>
): Promise<SubredditSettings> => {
  const currentSettings = await getSubredditSettings(subredditName);

  const updatedSettings: SubredditSettings = {
    ...currentSettings,
    ...updates,
    subredditName,
    updatedAt: new Date().toISOString(),
  };

  const settingsKey = getSettingsKey(subredditName);
  await redis.set(settingsKey, JSON.stringify(updatedSettings));

  return updatedSettings;
};

export const isSubredditAdmin = async (
  subredditName: string,
  username: string
): Promise<boolean> => {
  const settings = await getSubredditSettings(subredditName);
  return settings.admins.includes(username);
};

export const addSubredditAdmin = async (
  subredditName: string,
  username: string,
  _addedBy: string
): Promise<SubredditSettings> => {
  const settings = await getSubredditSettings(subredditName);

  if (settings.admins.includes(username)) {
    return settings;
  }

  const updatedAdmins = [...settings.admins, username];
  return updateSubredditSettings(subredditName, { admins: updatedAdmins });
};

export const removeSubredditAdmin = async (
  subredditName: string,
  username: string
): Promise<SubredditSettings> => {
  const settings = await getSubredditSettings(subredditName);

  const updatedAdmins = settings.admins.filter((admin) => admin !== username);
  return updateSubredditSettings(subredditName, { admins: updatedAdmins });
};

export const updateRules = async (
  subredditName: string,
  rules: string[] | null
): Promise<SubredditSettings> => {
  return updateSubredditSettings(subredditName, { rules });
};

export const updateCategories = async (
  subredditName: string,
  categories: string[]
): Promise<SubredditSettings> => {
  return updateSubredditSettings(subredditName, { categories });
};

export const updateTags = async (
  subredditName: string,
  tags: string[]
): Promise<SubredditSettings> => {
  return updateSubredditSettings(subredditName, { tags });
};

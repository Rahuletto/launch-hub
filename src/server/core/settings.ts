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

  // Clean up any admin entries that have u/ prefix
  const admins = stored.admins ?? defaults.admins;
  const cleanedAdmins = admins.map((admin) => {
    if (admin.toLowerCase().startsWith('u/')) {
      return admin.slice(2);
    }
    return admin;
  });

  // Remove duplicates that might result from cleanup
  const uniqueAdmins = Array.from(new Set(cleanedAdmins));

  // If we cleaned up any admins, persist the changes
  if (JSON.stringify(admins) !== JSON.stringify(uniqueAdmins)) {
    const cleanedSettings: SubredditSettings = {
      ...defaults,
      ...stored,
      admins: uniqueAdmins,
      subredditName,
      updatedAt: new Date().toISOString(),
    };
    await redis.set(settingsKey, JSON.stringify(cleanedSettings));
    return cleanedSettings;
  }

  return {
    ...defaults,
    ...stored,
    categories: stored.categories ?? defaults.categories,
    tags: stored.tags ?? defaults.tags,
    admins: uniqueAdmins,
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
  // Strip u/ prefix if present for lookup
  let cleanUsername = username;
  if (cleanUsername.toLowerCase().startsWith('u/')) {
    cleanUsername = cleanUsername.slice(2);
  }
  // Case-insensitive comparison
  return settings.admins.some((admin) => admin.toLowerCase() === cleanUsername.toLowerCase());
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

import { SubredditSettings, DEFAULT_RULES } from '../../shared/types/api';
import { redis } from '@devvit/web/server';

const SETTINGS_KEY_PREFIX = 'settings:';
const ADMINS_KEY_PREFIX = 'admins:';

// Helper to generate settings key
const getSettingsKey = (subredditName: string): string =>
  `${SETTINGS_KEY_PREFIX}${subredditName}`;

// Helper to generate admins key
const getAdminsKey = (subredditName: string): string =>
  `${ADMINS_KEY_PREFIX}${subredditName}`;

// Get default settings for a subreddit
const getDefaultSettings = (subredditName: string): SubredditSettings => ({
  subredditName,
  rules: null, // null means use DEFAULT_RULES
  categories: ['General', 'Productivity', 'Developer Tools', 'Design', 'AI/ML', 'SaaS', 'Mobile', 'Gaming', 'Education', 'Other'],
  tags: ['Free', 'Freemium', 'Paid', 'Open Source', 'Beta', 'New'],
  admins: [],
  updatedAt: new Date().toISOString(),
});

// Get subreddit settings
export const getSubredditSettings = async (subredditName: string): Promise<SubredditSettings> => {
  const settingsKey = getSettingsKey(subredditName);
  const settingsJson = await redis.get(settingsKey);

  if (!settingsJson) {
    return getDefaultSettings(subredditName);
  }

  return JSON.parse(settingsJson) as SubredditSettings;
};

// Get effective rules (custom or default)
export const getEffectiveRules = async (subredditName: string): Promise<string[]> => {
  const settings = await getSubredditSettings(subredditName);
  return settings.rules ?? DEFAULT_RULES;
};

// Update subreddit settings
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

// Check if a user is an admin for the subreddit
export const isSubredditAdmin = async (
  subredditName: string,
  username: string
): Promise<boolean> => {
  const settings = await getSubredditSettings(subredditName);
  return settings.admins.includes(username);
};

// Add an admin to the subreddit
export const addSubredditAdmin = async (
  subredditName: string,
  username: string,
  addedBy: string
): Promise<SubredditSettings> => {
  const settings = await getSubredditSettings(subredditName);

  if (settings.admins.includes(username)) {
    return settings; // Already an admin
  }

  const updatedAdmins = [...settings.admins, username];
  return updateSubredditSettings(subredditName, { admins: updatedAdmins });
};

// Remove an admin from the subreddit
export const removeSubredditAdmin = async (
  subredditName: string,
  username: string
): Promise<SubredditSettings> => {
  const settings = await getSubredditSettings(subredditName);

  const updatedAdmins = settings.admins.filter((admin) => admin !== username);
  return updateSubredditSettings(subredditName, { admins: updatedAdmins });
};

// Update rules
export const updateRules = async (
  subredditName: string,
  rules: string[] | null
): Promise<SubredditSettings> => {
  return updateSubredditSettings(subredditName, { rules });
};

// Update categories
export const updateCategories = async (
  subredditName: string,
  categories: string[]
): Promise<SubredditSettings> => {
  return updateSubredditSettings(subredditName, { categories });
};

// Update tags
export const updateTags = async (
  subredditName: string,
  tags: string[]
): Promise<SubredditSettings> => {
  return updateSubredditSettings(subredditName, { tags });
};


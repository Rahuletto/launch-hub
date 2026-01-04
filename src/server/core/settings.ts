import { SubredditSettings, DEFAULT_RULES } from '../../shared/types/api';
import { redis } from '@devvit/web/server';

const SETTINGS_KEY_PREFIX = 'settings:';

const getSettingsKey = (subredditName: string): string => `${SETTINGS_KEY_PREFIX}${subredditName}`;

const BOT_NAME = 'prodhunt';

const getDefaultSettings = (subredditName: string, installer?: string): SubredditSettings => {
  const cleanInstaller =
    installer?.toLowerCase() === BOT_NAME.toLowerCase() ? null : installer ?? null;

  return {
    subredditName,
    rules: null,
    categories: [],
    tags: [],
    admins: cleanInstaller ? [cleanInstaller] : [],
    installer: cleanInstaller,
    updatedAt: new Date().toISOString(),
  };
};

export const getSubredditSettings = async (
  subredditName: string,
  installer?: string,
  forceInstaller?: boolean
): Promise<SubredditSettings> => {
  const settingsKey = getSettingsKey(subredditName);
  const settingsJson = await redis.get(settingsKey);

  const defaults = getDefaultSettings(subredditName, installer);

  if (!settingsJson) {
    await redis.set(settingsKey, JSON.stringify(defaults));
    return defaults;
  }

  const stored = JSON.parse(settingsJson) as Partial<SubredditSettings>;

  // If currently the bot is the installer, and we have a real human now, swap them.
  const currentInstaller = stored.installer;
  const isBotInstaller = currentInstaller?.toLowerCase() === BOT_NAME.toLowerCase();
  const humanInstaller = installer?.toLowerCase() === BOT_NAME.toLowerCase() ? null : installer;

  if ((isBotInstaller || !currentInstaller || forceInstaller) && humanInstaller) {
    const adminsWithoutBot = (stored.admins ?? []).filter(
      (a) => a.toLowerCase() !== BOT_NAME.toLowerCase()
    );

    const updatedSettings: SubredditSettings = {
      ...defaults,
      ...stored,
      admins: Array.from(new Set([...adminsWithoutBot, humanInstaller])),
      installer: humanInstaller,
      subredditName,
      updatedAt: new Date().toISOString(),
    };
    await redis.set(settingsKey, JSON.stringify(updatedSettings));
    return updatedSettings;
  }

  const admins = stored.admins ?? defaults.admins;
  const cleanedAdmins = admins.map((admin) => {
    if (admin.toLowerCase().startsWith('u/')) {
      return admin.slice(2);
    }
    return admin;
  });

  const uniqueAdmins = Array.from(new Set(cleanedAdmins));

  return {
    ...defaults,
    ...stored,
    categories: stored.categories ?? defaults.categories,
    tags: stored.tags ?? defaults.tags,
    admins: uniqueAdmins,
    installer: stored.installer ?? defaults.installer,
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
  let cleanUsername = username;
  if (cleanUsername.toLowerCase().startsWith('u/')) {
    cleanUsername = cleanUsername.slice(2);
  }
  return settings.admins.some((admin) => admin.toLowerCase() === cleanUsername.toLowerCase());
};

export const addSubredditAdmin = async (
  subredditName: string,
  username: string,
  _addedBy: string
): Promise<SubredditSettings> => {
  const settings = await getSubredditSettings(subredditName);

  const alreadyExists = settings.admins.some(
    (admin) => admin.toLowerCase() === username.toLowerCase()
  );
  if (alreadyExists) {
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

  // Protection removed as per user request (allow removal of installers as admins)
  const updatedAdmins = settings.admins.filter(
    (admin) => admin.toLowerCase() !== username.toLowerCase()
  );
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

import { redis } from '@devvit/web/server';
import { PostSettings, LaunchPeriod } from '../../shared/types/api';
import { getSubredditSettings, updateSubredditSettings } from './settings';

const POST_SETTINGS_PREFIX = 'post_settings:';
const LEGACY_SETTINGS_PREFIX = 'post_settings:';

type LegacyPostSettings = {
  subredditName: string;
  title: string;
  launchPeriod: LaunchPeriod;
  updatedAt: string;
  updatedBy: string;
};

const isLegacySettings = (data: unknown): data is LegacyPostSettings => {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return (
    typeof obj.subredditName === 'string' &&
    typeof obj.title === 'string' &&
    typeof obj.launchPeriod === 'string' &&
    !('postId' in obj)
  );
};

const migrateLegacySettings = (legacy: LegacyPostSettings, postId: string): PostSettings => {
  return {
    postId,
    subredditName: legacy.subredditName,
    title: legacy.title,
    launchPeriod: legacy.launchPeriod,
    enabledCategories: null,
    enabledTags: null,
    updatedAt: legacy.updatedAt,
    updatedBy: legacy.updatedBy,
  };
};

export const getPostSettings = async (postId: string): Promise<PostSettings | null> => {
  const settingsKey = `${POST_SETTINGS_PREFIX}${postId}`;
  const settingsJson = await redis.get(settingsKey);

  if (!settingsJson) {
    return null;
  }

  const parsed = JSON.parse(settingsJson);

  if (isLegacySettings(parsed)) {
    const migrated = migrateLegacySettings(parsed, postId);
    await redis.set(settingsKey, JSON.stringify(migrated));
    return migrated;
  }

  return parsed as PostSettings;
};

const tryMigrateLegacySubredditSettings = async (
  postId: string,
  subredditName: string
): Promise<PostSettings | null> => {
  const legacyKey = `${LEGACY_SETTINGS_PREFIX}${subredditName}`;
  const legacyJson = await redis.get(legacyKey);

  if (!legacyJson) {
    return null;
  }

  try {
    const parsed = JSON.parse(legacyJson);

    if (isLegacySettings(parsed) || (parsed && typeof parsed === 'object' && 'title' in parsed)) {
      const migrated: PostSettings = {
        postId,
        subredditName,
        title: (parsed as { title?: string }).title || 'prodhunt',
        launchPeriod: (parsed as { launchPeriod?: LaunchPeriod }).launchPeriod || 'daily_weekly',
        enabledCategories: null,
        enabledTags: null,
        updatedAt: (parsed as { updatedAt?: string }).updatedAt || new Date().toISOString(),
        updatedBy: (parsed as { updatedBy?: string }).updatedBy || 'migration',
      };

      const newKey = `${POST_SETTINGS_PREFIX}${postId}`;
      await redis.set(newKey, JSON.stringify(migrated));

      return migrated;
    }
  } catch (e) {
    console.error('Error migrating legacy settings:', e);
  }

  return null;
};

export const getPostSettingsOrDefault = async (
  postId: string,
  subredditName: string
): Promise<PostSettings> => {
  const settings = await getPostSettings(postId);

  if (settings) {
    return settings;
  }

  const migratedSettings = await tryMigrateLegacySubredditSettings(postId, subredditName);
  if (migratedSettings) {
    return migratedSettings;
  }

  const subredditSettings = await getSubredditSettings(subredditName);

  const defaultSettings: PostSettings = {
    postId,
    subredditName,
    title: 'prodhunt',
    launchPeriod: 'daily_weekly',
    enabledCategories: [...subredditSettings.categories],
    enabledTags: [...subredditSettings.tags],
    updatedAt: new Date().toISOString(),
    updatedBy: 'system',
  };

  const settingsKey = `${POST_SETTINGS_PREFIX}${postId}`;
  await redis.set(settingsKey, JSON.stringify(defaultSettings));

  return defaultSettings;
};

export const updatePostSettings = async (
  postId: string,
  subredditName: string,
  title: string,
  launchPeriod: LaunchPeriod,
  updatedBy: string,
  enabledCategories?: string[] | null,
  enabledTags?: string[] | null
): Promise<PostSettings> => {
  const settingsKey = `${POST_SETTINGS_PREFIX}${postId}`;

  const currentSettings = await getPostSettingsOrDefault(postId, subredditName);

  const settings: PostSettings = {
    postId,
    subredditName,
    title,
    launchPeriod,
    enabledCategories:
      enabledCategories !== undefined ? enabledCategories : currentSettings.enabledCategories,
    enabledTags: enabledTags !== undefined ? enabledTags : currentSettings.enabledTags,
    updatedAt: new Date().toISOString(),
    updatedBy,
  };

  await redis.set(settingsKey, JSON.stringify(settings));

  return settings;
};

export const updatePostCategoriesAndTags = async (
  postId: string,
  subredditName: string,
  enabledCategories: string[] | null,
  enabledTags: string[] | null,
  updatedBy: string
): Promise<PostSettings> => {
  const currentSettings = await getPostSettingsOrDefault(postId, subredditName);

  return updatePostSettings(
    postId,
    subredditName,
    currentSettings.title,
    currentSettings.launchPeriod,
    updatedBy,
    enabledCategories,
    enabledTags
  );
};

export const addCategoryFromPost = async (
  postId: string,
  subredditName: string,
  category: string,
  updatedBy: string
): Promise<PostSettings> => {
  const subredditSettings = await getSubredditSettings(subredditName);
  if (!subredditSettings.categories.includes(category)) {
    await updateSubredditSettings(subredditName, {
      categories: [...subredditSettings.categories, category],
    });
  }

  const postSettings = await getPostSettingsOrDefault(postId, subredditName);

  let newEnabledCategories: string[];

  if (postSettings.enabledCategories === null) {
    newEnabledCategories = [...subredditSettings.categories, category];
  } else if (!postSettings.enabledCategories.includes(category)) {
    newEnabledCategories = [...postSettings.enabledCategories, category];
  } else {
    return postSettings;
  }

  return updatePostSettings(
    postId,
    subredditName,
    postSettings.title,
    postSettings.launchPeriod,
    updatedBy,
    newEnabledCategories,
    undefined
  );
};

export const addTagFromPost = async (
  postId: string,
  subredditName: string,
  tag: string,
  updatedBy: string
): Promise<PostSettings> => {
  const subredditSettings = await getSubredditSettings(subredditName);
  if (!subredditSettings.tags.includes(tag)) {
    await updateSubredditSettings(subredditName, {
      tags: [...subredditSettings.tags, tag],
    });
  }

  const postSettings = await getPostSettingsOrDefault(postId, subredditName);

  let newEnabledTags: string[];

  if (postSettings.enabledTags === null) {
    newEnabledTags = [...subredditSettings.tags, tag];
  } else if (!postSettings.enabledTags.includes(tag)) {
    newEnabledTags = [...postSettings.enabledTags, tag];
  } else {
    return postSettings;
  }

  return updatePostSettings(
    postId,
    subredditName,
    postSettings.title,
    postSettings.launchPeriod,
    updatedBy,
    undefined,
    newEnabledTags
  );
};

export const getEffectiveCategoriesForPost = async (
  postId: string,
  subredditName: string
): Promise<string[]> => {
  const postSettings = await getPostSettingsOrDefault(postId, subredditName);
  const subredditSettings = await getSubredditSettings(subredditName);

  if (postSettings.enabledCategories === null) {
    return subredditSettings.categories;
  }

  return postSettings.enabledCategories.filter((c) => subredditSettings.categories.includes(c));
};

export const getEffectiveTagsForPost = async (
  postId: string,
  subredditName: string
): Promise<string[]> => {
  const postSettings = await getPostSettingsOrDefault(postId, subredditName);
  const subredditSettings = await getSubredditSettings(subredditName);

  if (postSettings.enabledTags === null) {
    return subredditSettings.tags;
  }

  return postSettings.enabledTags.filter((t) => subredditSettings.tags.includes(t));
};

export const toggleCategoryForPost = async (
  postId: string,
  subredditName: string,
  category: string,
  enabled: boolean,
  updatedBy: string
): Promise<PostSettings> => {
  const postSettings = await getPostSettingsOrDefault(postId, subredditName);
  const subredditSettings = await getSubredditSettings(subredditName);

  let currentEnabled = postSettings.enabledCategories;
  if (currentEnabled === null) {
    currentEnabled = [...subredditSettings.categories];
  }

  let newEnabled: string[];
  if (enabled) {
    if (!currentEnabled.includes(category)) {
      newEnabled = [...currentEnabled, category];
    } else {
      newEnabled = currentEnabled;
    }
  } else {
    newEnabled = currentEnabled.filter((c) => c !== category);
  }

  return updatePostSettings(
    postId,
    subredditName,
    postSettings.title,
    postSettings.launchPeriod,
    updatedBy,
    newEnabled,
    undefined
  );
};

export const toggleTagForPost = async (
  postId: string,
  subredditName: string,
  tag: string,
  enabled: boolean,
  updatedBy: string
): Promise<PostSettings> => {
  const postSettings = await getPostSettingsOrDefault(postId, subredditName);
  const subredditSettings = await getSubredditSettings(subredditName);

  let currentEnabled = postSettings.enabledTags;
  if (currentEnabled === null) {
    currentEnabled = [...subredditSettings.tags];
  }

  let newEnabled: string[];
  if (enabled) {
    if (!currentEnabled.includes(tag)) {
      newEnabled = [...currentEnabled, tag];
    } else {
      newEnabled = currentEnabled;
    }
  } else {
    newEnabled = currentEnabled.filter((t) => t !== tag);
  }

  return updatePostSettings(
    postId,
    subredditName,
    postSettings.title,
    postSettings.launchPeriod,
    updatedBy,
    undefined,
    newEnabled
  );
};

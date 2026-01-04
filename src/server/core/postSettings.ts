import { redis } from '@devvit/web/server';
import { PostSettings, LaunchPeriod } from '../../shared/types/api';
import { getSubredditSettings } from './settings';

const POST_SETTINGS_PREFIX = 'post_settings:';

export const getPostSettings = async (postId: string): Promise<PostSettings | null> => {
  const settingsKey = `${POST_SETTINGS_PREFIX}${postId}`;
  const settingsJson = await redis.get(settingsKey);

  if (!settingsJson) return null;

  const parsed = JSON.parse(settingsJson);
  
  // Migration: ensure createdBy exists
  if (!parsed.createdBy) {
      parsed.createdBy = parsed.updatedBy || 'system';
      await redis.set(settingsKey, JSON.stringify(parsed));
  }

  return parsed as PostSettings;
};

export const getPostSettingsOrDefault = async (
  postId: string,
  subredditName: string
): Promise<PostSettings> => {
  const settings = await getPostSettings(postId);
  if (settings) return settings;

  const subredditSettings = await getSubredditSettings(subredditName);

  const defaultSettings: PostSettings = {
    postId,
    subredditName,
    title: 'launchpad',
    launchPeriod: 'weekly',
    enabledCategories: [...subredditSettings.categories],
    enabledTags: [...subredditSettings.tags],
    createdBy: 'system', // Should be overwritten by creation logic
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
  enabledTags?: string[] | null,
  createdBy?: string
): Promise<PostSettings> => {
  const settingsKey = `${POST_SETTINGS_PREFIX}${postId}`;
  const currentSettings = await getPostSettingsOrDefault(postId, subredditName);

  const settings: PostSettings = {
    postId,
    subredditName,
    title,
    launchPeriod,
    enabledCategories: enabledCategories !== undefined ? enabledCategories : currentSettings.enabledCategories,
    enabledTags: enabledTags !== undefined ? enabledTags : currentSettings.enabledTags,
    createdBy: createdBy || currentSettings.createdBy || updatedBy,
    updatedAt: new Date().toISOString(),
    updatedBy,
  };

  await redis.set(settingsKey, JSON.stringify(settings));
  return settings;
};

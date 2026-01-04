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

export const getEffectiveCategoriesForPost = async (
  postId: string,
  subredditName: string
): Promise<string[]> => {
  const settings = await getPostSettingsOrDefault(postId, subredditName);
  return settings.enabledCategories || [];
};

export const getEffectiveTagsForPost = async (
  postId: string,
  subredditName: string
): Promise<string[]> => {
  const settings = await getPostSettingsOrDefault(postId, subredditName);
  return settings.enabledTags || [];
};

export const toggleCategoryForPost = async (
  postId: string,
  subredditName: string,
  category: string,
  enabled: boolean,
  updatedBy: string
): Promise<PostSettings> => {
  const currentSettings = await getPostSettingsOrDefault(postId, subredditName);
  let enabledCategories = currentSettings.enabledCategories || [];

  if (enabled) {
    if (!enabledCategories.includes(category)) {
      enabledCategories = [...enabledCategories, category];
    }
  } else {
    enabledCategories = enabledCategories.filter((c) => c !== category);
  }

  return updatePostSettings(
    postId,
    subredditName,
    currentSettings.title,
    currentSettings.launchPeriod,
    updatedBy,
    enabledCategories,
    currentSettings.enabledTags
  );
};

export const toggleTagForPost = async (
  postId: string,
  subredditName: string,
  tag: string,
  enabled: boolean,
  updatedBy: string
): Promise<PostSettings> => {
  const currentSettings = await getPostSettingsOrDefault(postId, subredditName);
  let enabledTags = currentSettings.enabledTags || [];

  if (enabled) {
    if (!enabledTags.includes(tag)) {
      enabledTags = [...enabledTags, tag];
    }
  } else {
    enabledTags = enabledTags.filter((t) => t !== tag);
  }

  return updatePostSettings(
    postId,
    subredditName,
    currentSettings.title,
    currentSettings.launchPeriod,
    updatedBy,
    currentSettings.enabledCategories,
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
  
  // Add to subreddit-level categories if not already present
  if (!subredditSettings.categories.includes(category)) {
    subredditSettings.categories.push(category);
    // Note: This assumes there's a way to save subreddit settings
    // For now, we'll just add to post-level settings
  }

  // Enable it for this post
  return toggleCategoryForPost(postId, subredditName, category, true, updatedBy);
};

export const addTagFromPost = async (
  postId: string,
  subredditName: string,
  tag: string,
  updatedBy: string
): Promise<PostSettings> => {
  const subredditSettings = await getSubredditSettings(subredditName);
  
  // Add to subreddit-level tags if not already present
  if (!subredditSettings.tags.includes(tag)) {
    subredditSettings.tags.push(tag);
    // Note: This assumes there's a way to save subreddit settings
    // For now, we'll just add to post-level settings
  }

  // Enable it for this post
  return toggleTagForPost(postId, subredditName, tag, true, updatedBy);
};

import { reddit } from '@devvit/web/server';

export interface CreatePostOptions {
  title?: string;
}

export const createPost = async (options: CreatePostOptions = {}) => {
  const title = options.title || 'launchhub';

  return await reddit.submitCustomPost({
    title,
    splash: {
      backgroundUri: 'splash-background.png',
      appIconUri: 'app-icon.png',
    },
  });
};

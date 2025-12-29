import { reddit } from '@devvit/web/server';

export interface CreatePostOptions {
  title?: string;
}

export const createPost = async (options: CreatePostOptions = {}) => {
  const title = options.title || 'launchhub';

  return reddit.submitCustomPost({
    title,
    splash: {
      appIconUri: 'app-icon.png',
    },
  });
};

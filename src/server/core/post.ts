import { reddit } from '@devvit/web/server';

export interface CreatePostOptions {
  title?: string;
}

export const createPost = async (options: CreatePostOptions = {}) => {
  const title = options.title || 'prodhunt';

  return await reddit.submitCustomPost({
    title,
  });
};

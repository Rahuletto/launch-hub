import { Router, Response } from 'express';
import { reddit, context } from '@devvit/web/server';
import { LaunchPeriod } from '../../shared/types/api';
import { UIResponse } from '../types';
import { createPost } from '../core/post';
import { getPostSettingsOrDefault, updatePostSettings } from '../core/postSettings';
import { getSubredditSettings } from '../core/settings';

const router = Router();

router.post('/internal/on-app-install', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();
    res.json({
      status: 'success',
      message: `Post created in subreddit ${context.subredditName} with id ${post.id}`,
    });
  } catch (error) {
    res.status(400).json({ status: 'error', message: 'Failed to create post' });
  }
});

router.post(
  '/internal/menu/post-create',
  async (_req, res: Response<UIResponse>): Promise<void> => {
    try {
      const { subredditName } = context;

      if (!subredditName) {
        res.status(400).json({ showToast: 'Subreddit name is required' });
        return;
      }

      res.json({
        showForm: {
          name: 'postCreateForm',
          form: {
            title: 'Create a Community Launchpad',
            description: 'Configure the post title and voting window',
            fields: [
              {
                type: 'string',
                name: 'title',
                label: 'Post Title',
                helpText:
                  'Examples: Community Launchpad | Launchpad: Tools for Creators or Parenting Essentials | Weekly Project Showcase',
                required: true,
                defaultValue: 'launchpad',
              },
              {
                type: 'select',
                name: 'launchPeriod',
                label: 'Voting window',
                helpText:
                  'Choose Daily for large, active subreddits. Choose Weekly for niche subreddits',
                required: true,
                options: [
                  { label: 'Daily', value: 'daily' },
                  { label: 'Weekly', value: 'weekly' },
                ],
                defaultValue: ['weekly'],
              },
            ],
            acceptLabel: 'Create Post',
            cancelLabel: 'Cancel',
          },
        },
      });
    } catch (error) {
      res.status(400).json({ showToast: 'Failed to load form' });
    }
  }
);

router.post(
  '/internal/form/post-create-submit',
  async (req, res: Response<UIResponse>): Promise<void> => {
    try {
      const { subredditName } = context;
      const username = await reddit.getCurrentUsername();

      if (!subredditName) {
        res.json({ showToast: 'Subreddit name is required' });
        return;
      }

      const { title, launchPeriod } = req.body as {
        title: string;
        launchPeriod: string[] | string;
      };

      const launchPeriodValue = Array.isArray(launchPeriod) ? launchPeriod[0] : launchPeriod;

      if (!title || !launchPeriodValue) {
        res.json({ showToast: 'Title and launch period are required' });
        return;
      }

      const post = await createPost({ title });

      // Force this user to be the installer in Subreddit Settings
      if (username) {
        await getSubredditSettings(subredditName, username, true);
      }

      await updatePostSettings(
        post.id,
        subredditName,
        title,
        launchPeriodValue as LaunchPeriod,
        username ?? 'anonymous',
        undefined,
        undefined,
        username ?? 'anonymous'
      );

      res.json({
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
      });
    } catch (error) {
      res.json({ showToast: 'Failed to create post' });
    }
  }
);

router.post(
  '/internal/menu/post-settings',
  async (req, res: Response<UIResponse>): Promise<void> => {
    try {
      const contextPostId = context.postId;
      const contextSubredditName = context.subredditName;

      const body = req.body as { postId?: string; subredditName?: string } | undefined;
      const postId = contextPostId || body?.postId;
      const subredditName = contextSubredditName || body?.subredditName;

      if (!postId || !subredditName) {
        res.status(400).json({
          showToast:
            'Post context is required. Please access this menu from within a launchpad post.',
        });
        return;
      }

      const currentSettings = await getPostSettingsOrDefault(postId, subredditName);

      res.json({
        showForm: {
          name: 'postSettingsForm',
          data: {
            postId,
            subredditName,
          },
          form: {
            title: 'Edit Post Settings',
            description: 'Update the post title and launch schedule for this post.',
            fields: [
              {
                type: 'string',
                name: 'title',
                label: 'Post Title',
                helpText: 'The title that will appear on the Reddit post',
                required: true,
                defaultValue: currentSettings.title,
              },
            ],
            acceptLabel: 'Save Title',
            cancelLabel: 'Cancel',
          },
        },
      });
    } catch (error) {
      res.status(400).json({ showToast: 'Failed to load form' });
    }
  }
);

router.post(
  '/internal/form/post-settings-submit',
  async (req, res: Response<UIResponse>): Promise<void> => {
    try {
      const contextPostId = context.postId;
      const contextSubredditName = context.subredditName;
      const username = await reddit.getCurrentUsername();

      const body = req.body as {
        title: string;
        launchPeriod: string[] | string;
        postId?: string;
        subredditName?: string;
      };

      const postId = contextPostId || body.postId;
      const subredditName = contextSubredditName || body.subredditName;

      if (!postId || !subredditName) {
        res.json({ showToast: 'Post context is required. Try accessing from within a post.' });
        return;
      }

      const currentSettings = await getPostSettingsOrDefault(postId, subredditName);

      const launchPeriodValue = body.launchPeriod
        ? Array.isArray(body.launchPeriod)
          ? body.launchPeriod[0]
          : body.launchPeriod
        : currentSettings.launchPeriod;

      if (!body.title) {
        res.json({ showToast: 'Title is required' });
        return;
      }

      await updatePostSettings(
        postId,
        subredditName,
        body.title,
        launchPeriodValue as LaunchPeriod,
        username ?? 'anonymous'
      );

      res.json({ showToast: 'Post settings saved successfully!' });
    } catch (error) {
      res.json({ showToast: 'Failed to save post settings' });
    }
  }
);

export default router;

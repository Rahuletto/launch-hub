import { Router, Response } from 'express';
import { reddit, context } from '@devvit/web/server';
import { LaunchPeriod } from '../../shared/types/api';
import { UIResponse } from '../types';
import { createPost } from '../core/post';
import { getPostSettingsOrDefault, updatePostSettings } from '../core/postSettings';

const router = Router();

router.post('/internal/on-app-install', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();
    res.json({
      status: 'success',
      message: `Post created in subreddit ${context.subredditName} with id ${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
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
            title: 'Create New Prodhunt Post',
            description: 'Configure the post title and launch schedule',
            fields: [
              {
                type: 'string',
                name: 'title',
                label: 'Post Title',
                helpText: 'The title that will appear on the Reddit post',
                required: true,
                defaultValue: 'prodhunt',
              },
              {
                type: 'select',
                name: 'launchPeriod',
                label: 'Launch Schedule',
                helpText: 'How often should products be launched?',
                required: true,
                options: [
                  { label: 'Daily', value: 'daily' },
                  { label: 'Weekly', value: 'weekly' },
                  { label: 'Daily & Weekly', value: 'daily_weekly' },
                ],
                defaultValue: ['daily_weekly'],
              },
            ],
            acceptLabel: 'Create Post',
            cancelLabel: 'Cancel',
          },
        },
      });
    } catch (error) {
      console.error(`Error showing post create form: ${error}`);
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

      await updatePostSettings(
        post.id,
        subredditName,
        title,
        launchPeriodValue as LaunchPeriod,
        username ?? 'anonymous'
      );

      res.json({
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
      });
    } catch (error) {
      console.error(`Error creating post: ${error}`);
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

      console.log('Menu post-settings context:', {
        contextPostId,
        contextSubredditName,
        bodyPostId: body?.postId,
      });

      if (!postId || !subredditName) {
        res.status(400).json({
          showToast:
            'Post context is required. Please access this menu from within a prodhunt post.',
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
      console.error(`Error showing post settings form: ${error}`);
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

      console.log('Form submit - Full context:', JSON.stringify(context));
      console.log('Form submit - Request body:', JSON.stringify(req.body));

      const body = req.body as {
        title: string;
        launchPeriod: string[] | string;
        postId?: string;
        subredditName?: string;
      };

      const postId = contextPostId || body.postId;
      const subredditName = contextSubredditName || body.subredditName;

      console.log('Form submit - Resolved postId:', postId, 'subredditName:', subredditName);

      if (!postId || !subredditName) {
        console.log(
          'Form submit - Missing context, contextPostId:',
          contextPostId,
          'bodyPostId:',
          body.postId
        );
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
      console.error(`Error saving post settings: ${error}`);
      res.json({ showToast: 'Failed to save post settings' });
    }
  }
);

export default router;

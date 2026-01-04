import { Router } from 'express';
import { reddit, context } from '@devvit/web/server';
import { InitResponse } from '../../shared/types/api';
import { isSubredditAdmin, getSubredditSettings } from '../core/settings';
import { checkIsModerator } from '../utils/auth';

const router = Router();

router.get<object, InitResponse | { status: string; message: string }>(
  '/api/init',
  async (_req, res): Promise<void> => {
    const { postId, subredditId, subredditName } = context;

    if (!postId) {
      res.status(400).json({
        status: 'error',
        message: 'postId is required but missing from context',
      });
      return;
    }

    try {
      const username = await reddit.getCurrentUsername();
      let userAvatar: string | null = null;

      const defaultAvatar = `https://www.redditstatic.com/avatars/defaults/v2/avatar_default_1.png`;
      if (username) {
        userAvatar = (await reddit.getSnoovatarUrl(username)) ?? defaultAvatar;
      }

      let isMod = false;
      let isAdmin = false;
      if (username && subredditName) {
        isMod = await checkIsModerator(subredditName, username);
        await getSubredditSettings(subredditName, username);
        isAdmin = await isSubredditAdmin(subredditName, username);
      }

      res.json({
        type: 'init',
        postId,
        username: username ?? 'anonymous',
        userAvatar,
        subredditName: subredditName ?? '',
        subredditId: subredditId ?? '',
        isMod,
        isAdmin,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? `Initialization failed: ${error.message}` : 'Unknown error';
      res.status(400).json({ status: 'error', message: errorMessage });
    }
  }
);

export default router;

import { Router } from 'express';
import { reddit, context } from '@devvit/web/server';
import {
  getSubredditSettings,
  getEffectiveRules,
  updateSubredditSettings,
  isSubredditAdmin,
  addSubredditAdmin,
  removeSubredditAdmin,
} from '../core/settings';
import { checkIsModerator } from '../utils/auth';
import { getPostSettingsOrDefault, updatePostSettings } from '../core/postSettings';

const router = Router();

router.get('/api/settings', async (_req, res): Promise<void> => {
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!subredditName) {
    res.status(400).json({ status: 'error', message: 'subredditName is required' });
    return;
  }

  try {
    const { postId } = context;
    const settings = await getSubredditSettings(subredditName, username);
    const rules = await getEffectiveRules(subredditName);
    
    let currentPostInstaller: string | null = null;
    if (postId) {
      const postSettings = await getPostSettingsOrDefault(postId, subredditName);
      currentPostInstaller = postSettings.createdBy;
    }
    
    res.json({ ...settings, effectiveRules: rules, currentPostInstaller });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.put('/api/settings', async (req, res): Promise<void> => {
  const { subredditName, postId } = context;
  const username = await reddit.getCurrentUsername();

  if (!subredditName || !username) {
    res.status(400).json({ status: 'error', message: 'Authentication required' });
    return;
  }

  const isMod = checkIsModerator ? await checkIsModerator(subredditName, username) : false;
  const isAdmin = await isSubredditAdmin(subredditName, username);

  if (!isMod && !isAdmin) {
    res.status(403).json({ status: 'error', message: 'Moderator or admin access required' });
    return;
  }

  try {
    const { rules, categories, tags } = req.body as {
      rules?: string[] | null;
      categories?: string[];
      tags?: string[];
    };

    const updates: {
      rules?: string[] | null;
      categories?: string[];
      tags?: string[];
    } = {};
    if (rules !== undefined) updates.rules = rules;
    if (categories !== undefined) updates.categories = categories;
    if (tags !== undefined) updates.tags = tags;

    const settings = await updateSubredditSettings(subredditName, updates);

    if (categories && postId) {
      const postSettings = await getPostSettingsOrDefault(postId, subredditName);
      const newEnabledCategories = postSettings.enabledCategories
        ? [...new Set([...postSettings.enabledCategories, ...categories])]
        : categories;
      await updatePostSettings(
        postId,
        subredditName,
        postSettings.title,
        postSettings.launchPeriod,
        username,
        newEnabledCategories,
        postSettings.enabledTags
      );
    }

    res.json(settings);
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.post('/api/admins', async (req, res): Promise<void> => {
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!subredditName || !username) {
    res.status(400).json({ status: 'error', message: 'Authentication required' });
    return;
  }

  const isMod = await checkIsModerator(subredditName, username);
  if (!isMod) {
    res.status(403).json({ status: 'error', message: 'Moderator access required' });
    return;
  }

  try {
    let { adminUsername } = req.body as { adminUsername: string };

    if (!adminUsername) {
      res.status(400).json({ status: 'error', message: 'adminUsername is required' });
      return;
    }

    adminUsername = adminUsername.trim();
    if (adminUsername.toLowerCase().startsWith('u/')) {
      adminUsername = adminUsername.slice(2);
    }

    const settings = await addSubredditAdmin(subredditName, adminUsername, username);

    let notificationSent = false;

    try {
      await reddit.modMail.createConversation({
        to: adminUsername,
        subject: `You have been granted admin access to Community-Launchpad on r/${subredditName}`,
        body: `Hi u/${adminUsername},

You have been granted admin access to Community-Launchpad on r/${subredditName} by u/${username}

As an admin, you can:
- Review and approve submissions
- Review and take action on reported items
- Manage listings and launch queue 
- Manage categories and tags 
- Manage admins and rules

Visit the post in subreddit and click on the menu icon (☰) in the app to start managing launchpad.

_Community-Launchpad team_`,
        isAuthorHidden: false,
        subredditName: subredditName,
      });
      notificationSent = true;
    } catch (modmailError) {}

    if (!notificationSent) {
      try {
        await reddit.sendPrivateMessage({
          to: adminUsername,
          subject: `You have been granted admin access to Community-Launchpad on r/${subredditName}`,
          text: `Hi u/${adminUsername},

You have been granted admin access to Community-Launchpad on r/${subredditName} by u/${username}

As an admin, you can:
- Review and approve submissions
- Review and take action on reported items
- Manage listings and launch queue 
- Manage categories and tags 
- Manage admins and rules

Visit the post in subreddit and click on the menu icon (☰) in the app to start managing launchpad.

_Community-Launchpad team_`,
        });
      } catch (pmError) {}
    }

    res.json(settings);
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.delete('/api/admins/:adminUsername', async (req, res): Promise<void> => {
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();
  const adminUsername = req.params.adminUsername;

  if (!subredditName || !username) {
    res.status(400).json({ status: 'error', message: 'Authentication required' });
    return;
  }

  const isMod = await checkIsModerator(subredditName, username);
  if (!isMod) {
    res.status(403).json({ status: 'error', message: 'Moderator access required' });
    return;
  }

  try {
    const settings = await removeSubredditAdmin(subredditName, adminUsername);
    res.json(settings);
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;

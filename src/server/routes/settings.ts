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

const router = Router();

router.get('/api/settings', async (_req, res): Promise<void> => {
  const { subredditName } = context;

  if (!subredditName) {
    res.status(400).json({ status: 'error', message: 'subredditName is required' });
    return;
  }

  try {
    const settings = await getSubredditSettings(subredditName);
    const rules = await getEffectiveRules(subredditName);
    res.json({ ...settings, effectiveRules: rules });
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.put('/api/settings', async (req, res): Promise<void> => {
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!subredditName || !username) {
    res.status(400).json({ status: 'error', message: 'Authentication required' });
    return;
  }

  const isMod = await checkIsModerator(subredditName, username);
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
    res.json(settings);
  } catch (error) {
    console.error('Error updating settings:', error);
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

    // Trim u/ prefix if present
    adminUsername = adminUsername.trim();
    if (adminUsername.toLowerCase().startsWith('u/')) {
      adminUsername = adminUsername.slice(2);
    }

    const settings = await addSubredditAdmin(subredditName, adminUsername, username);

    // Send notification to the new admin (Try Modmail first, fallback to PM)
    console.log(`Attempting to send admin notification to ${adminUsername}`);

    let notificationSent = false;

    // 1. Try Modmail First
    try {
      await reddit.modMail.createConversation({
        to: adminUsername,
        subject: `You've been added as a LaunchHub admin for r/${subredditName}`,
        body: `Hi u/${adminUsername},

You have been granted admin access to LaunchHub on r/${subredditName} by u/${username}.

As an admin, you can:
- Review and approve product submissions
- Manage product listings
- Access moderation settings

Visit the subreddit to start managing products!

— The LaunchHub Team`,
        isAuthorHidden: false,
        subredditName: subredditName,
      });
      console.log(`Successfully sent admin notification Modmail to ${adminUsername}`);
      notificationSent = true;
    } catch (modmailError) {
      console.error(
        'Failed to send admin notification via Modmail, attempting PM fallback:',
        modmailError
      );
    }

    // 2. Fallback to Private Message if Modmail failed
    if (!notificationSent) {
      try {
        await reddit.sendPrivateMessage({
          to: adminUsername,
          subject: `You've been added as a LaunchHub admin for r/${subredditName}`,
          text: `Hi u/${adminUsername},

You have been granted admin access to LaunchHub on r/${subredditName} by u/${username}.

As an admin, you can:
- Review and approve product submissions
- Manage product listings
- Access moderation settings

Visit the subreddit to start managing products!

— The LaunchHub Team`,
        });
        console.log(`Successfully sent admin notification PM to ${adminUsername}`);
      } catch (pmError) {
        console.error('Failed to send admin notification via PM as well:', pmError);
      }
    }

    res.json(settings);
  } catch (error) {
    console.error('Error adding admin:', error);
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
    console.error('Error removing admin:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;

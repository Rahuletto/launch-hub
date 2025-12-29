import { Router } from 'express';
import { reddit, context } from '@devvit/web/server';
import { getProductsBySubreddit, getProductsUnderReview } from '../core/products';
import { getSubredditSettings } from '../core/settings';
import { ProductData } from '../../shared/types/api';

const router = Router();

const getTodayRange = (): { start: Date; end: Date } => {
  const now = new Date();
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0)
  );
  const end = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999)
  );
  return { start, end };
};

const isLaunchingToday = (product: ProductData): boolean => {
  const { start, end } = getTodayRange();
  const launchDate = new Date(product.launchDate);
  return launchDate >= start && launchDate <= end;
};

const isScheduledForToday = (product: ProductData): boolean => {
  return product.status === 'scheduled' && isLaunchingToday(product);
};

const isLaunchedToday = (product: ProductData): boolean => {
  return product.status === 'launched' && isLaunchingToday(product);
};

router.post('/internal/scheduler/daily-modmail-summary', async (_req, res): Promise<void> => {
  try {
    const { subredditName } = context;

    if (!subredditName) {
      res.status(400).json({ status: 'error', message: 'Subreddit context required' });
      return;
    }

    const allProducts = await getProductsBySubreddit(subredditName, true);
    const productsUnderReview = await getProductsUnderReview(subredditName);
    const settings = await getSubredditSettings(subredditName);

    const scheduledToday = allProducts.filter(isScheduledForToday);
    const launchingToday = allProducts.filter(isLaunchedToday);
    const flaggedItems = productsUnderReview;

    const scheduledCount = scheduledToday.length;
    const launchingCount = launchingToday.length;
    const flaggedCount = flaggedItems.length;

    const messageBody = `Daily summary of Community Launchpad in r/${subredditName} subreddit
 - Launches scheduled today: ${scheduledCount.toString().padStart(2, '0')}
 - Launches today: ${launchingCount.toString().padStart(2, '0')}
 - Flagged items pending review: ${flaggedCount.toString().padStart(2, '0')}`;

    const admins = settings.admins || [];

    if (admins.length === 0) {
      res.json({
        status: 'success',
        message: 'No admins configured, skipping modmail',
        stats: { scheduledCount, launchingCount, flaggedCount },
      });
      return;
    }

    const sendResults: {
      username: string;
      success: boolean;
      error?: string;
    }[] = [];

    for (const adminUsername of admins) {
      try {
        await reddit.sendPrivateMessage({
          to: adminUsername,
          subject: `[Daily Summary] Community Launchpad - r/${subredditName}`,
          text: messageBody,
        });

        sendResults.push({ username: adminUsername, success: true });
      } catch (sendError) {
        const errorMessage = sendError instanceof Error ? sendError.message : 'Unknown error';
        sendResults.push({
          username: adminUsername,
          success: false,
          error: errorMessage,
        });
      }
    }

    const successCount = sendResults.filter((r) => r.success).length;

    res.json({
      status: 'success',
      message: `Daily summary sent to ${successCount}/${admins.length} admins`,
      stats: { scheduledCount, launchingCount, flaggedCount },
      sendResults,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;

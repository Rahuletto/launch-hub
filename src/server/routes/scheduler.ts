import { Router } from 'express';
import { reddit, context } from '@devvit/web/server';
import { getProductsBySubreddit, getProductsUnderReview } from '../core/products';
import { getSubredditSettings } from '../core/settings';
import { ProductData } from '../../shared/types/api';

const router = Router();

// PST is UTC-8, using fixed offset for consistency with client-side logic
const PST_OFFSET_MS = 8 * 3600000;

/**
 * Get current time in PST by subtracting 8 hours from UTC.
 */
const getPSTNow = (): Date => {
  const now = new Date();
  return new Date(now.getTime() - PST_OFFSET_MS);
};

/**
 * Convert a date to a PST date string (YYYY-MM-DD).
 */
const toDateString = (date: Date): string => {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
};

/**
 * Get today's date in PST as a string (YYYY-MM-DD).
 */
const getTodayPSTString = (): string => {
  return toDateString(getPSTNow());
};

/**
 * Get ISO week key (YYYY-Www) for a date in PST.
 */
const getWeekKey = (date: Date): string => {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNum = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
};

/**
 * Get current week key in PST.
 */
const getCurrentWeekKey = (): string => {
  return getWeekKey(getPSTNow());
};

/**
 * Check if a product is launching today (in PST).
 */
const isLaunchingToday = (product: ProductData): boolean => {
  if (!product.launchDate) return false;
  const todayStr = getTodayPSTString();
  const launchDate = new Date(product.launchDate);
  const launchPST = new Date(launchDate.getTime() - PST_OFFSET_MS);
  const launchStr = toDateString(launchPST);
  return launchStr === todayStr;
};

/**
 * Check if a product is launching this week (in PST).
 */
const isLaunchingThisWeek = (product: ProductData): boolean => {
  if (!product.launchDate) return false;
  const currentWeek = getCurrentWeekKey();
  const launchDate = new Date(product.launchDate);
  const launchPST = new Date(launchDate.getTime() - PST_OFFSET_MS);
  const launchWeek = getWeekKey(launchPST);
  return launchWeek === currentWeek;
};

const isScheduledForToday = (product: ProductData): boolean => {
  return product.status === 'scheduled' && isLaunchingToday(product);
};

const isScheduledForThisWeek = (product: ProductData): boolean => {
  return product.status === 'scheduled' && isLaunchingThisWeek(product);
};

const isLaunchedToday = (product: ProductData): boolean => {
  return product.status === 'launched' && isLaunchingToday(product);
};

const isLaunchedThisWeek = (product: ProductData): boolean => {
  return product.status === 'launched' && isLaunchingThisWeek(product);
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

    // Daily counts
    const launchedTodayCount = allProducts.filter(isLaunchedToday).length;
    const scheduledTodayCount = allProducts.filter(isScheduledForToday).length;

    // Weekly counts
    const launchedThisWeekCount = allProducts.filter(isLaunchedThisWeek).length;
    const scheduledThisWeekCount = allProducts.filter(isScheduledForThisWeek).length;

    // Flagged items
    const flaggedCount = productsUnderReview.length;

    const pad = (n: number) => n.toString().padStart(2, '0');

    const messageBody = `Daily summary of Community Launchpad in r/${subredditName} subreddit
 - Live Today / This Week: ${pad(launchedTodayCount)} / ${pad(launchedThisWeekCount)}
 - New Launches scheduled: ${pad(scheduledTodayCount)}
 - Flagged items pending review: ${pad(flaggedCount)}`;

    const admins = settings.admins || [];

    if (admins.length === 0) {
      res.json({
        status: 'success',
        message: 'No admins configured, skipping modmail',
        stats: {
          launchedTodayCount,
          launchedThisWeekCount,
          scheduledTodayCount,
          scheduledThisWeekCount,
          flaggedCount,
        },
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
      stats: {
        launchedTodayCount,
        launchedThisWeekCount,
        scheduledTodayCount,
        scheduledThisWeekCount,
        flaggedCount,
      },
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

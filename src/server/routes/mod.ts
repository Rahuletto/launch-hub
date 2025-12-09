import { Router } from 'express';
import { reddit, context } from '@devvit/web/server';
import { ProductStatus } from '../../shared/types/api';
import {
  getProductsBySubreddit,
  updateProductStatus,
  dismissReports,
  deleteReport,
  getProductsUnderReview,
} from '../core/products';
import { isSubredditAdmin } from '../core/settings';
import { checkIsModerator } from '../utils/auth';

const router = Router();

router.get('/api/mod/products', async (_req, res): Promise<void> => {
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
    const products = await getProductsBySubreddit(subredditName, true);
    res.json(products);
  } catch (error) {
    console.error('Error fetching mod products:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.post('/api/mod/products/:id/dismiss-reports', async (req, res): Promise<void> => {
  const productId = req.params.id;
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
    const updatedProduct = await dismissReports(productId);
    if (!updatedProduct) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }

    res.json(updatedProduct);
  } catch (error) {
    console.error('Error dismissing reports:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.delete('/api/mod/products/:id/reports/:reportId', async (req, res): Promise<void> => {
  const { id: productId, reportId } = req.params;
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
    const updatedProduct = await deleteReport(productId, reportId);
    if (!updatedProduct) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }

    res.json(updatedProduct);
  } catch (error) {
    console.error('Error deleting report:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.get('/api/mod/reviews', async (_req, res): Promise<void> => {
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
    const products = await getProductsUnderReview(subredditName);
    res.json(products);
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.put('/api/mod/products/:id/status', async (req, res): Promise<void> => {
  const productId = req.params.id;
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
    const { status, reviewNotes } = req.body as {
      status: ProductStatus;
      reviewNotes?: string;
    };

    if (!status) {
      res.status(400).json({ status: 'error', message: 'status is required' });
      return;
    }

    const updatedProduct = await updateProductStatus(productId, status, reviewNotes);
    if (!updatedProduct) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }

    res.json(updatedProduct);
  } catch (error) {
    console.error('Error updating product status:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;

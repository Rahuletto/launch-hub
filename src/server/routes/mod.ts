import { Router } from 'express';
import { reddit, context } from '@devvit/web/server';
import { ProductStatus } from '../../shared/types/api';
import {
  getProductsBySubreddit,
  getProductById,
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

    // Send modmail notification when requesting changes
    if (status === 'action_required' && updatedProduct.authorName) {
      try {
        const product = await getProductById(productId);
        const productTitle = product?.title || 'Your product';

        await reddit.sendPrivateMessage({
          to: updatedProduct.authorName,
          subject: `Changes requested for "${productTitle}" on r/${subredditName}`,
          text: `Hi u/${updatedProduct.authorName},

The moderation team on r/${subredditName} has reviewed your product submission and requested some changes before it can be approved.

**Product:** ${productTitle}

${reviewNotes ? `**Requested Changes:**\n${reviewNotes}` : 'Please review your submission and make the necessary updates.'}

You can edit your product by visiting the LaunchHub app on r/${subredditName} and going to your account page.

If you have any questions, please reach out to the moderation team.

— The r/${subredditName} Moderation Team`,
        });
      } catch (msgError) {
        // Log but don't fail the request if messaging fails
        console.error('Failed to send change request notification:', msgError);
      }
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

// Send a private message to the product owner
router.post('/api/mod/products/:id/message', async (req, res): Promise<void> => {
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
    const { subject, message } = req.body as { subject: string; message: string };

    if (!message) {
      res.status(400).json({ status: 'error', message: 'Message is required' });
      return;
    }

    const product = await getProductById(productId);
    if (!product) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }

    const productTitle = product.title || 'Your product';
    const actualSubject = subject || `Message regarding "${productTitle}" on r/${subredditName}`;

    await reddit.sendPrivateMessage({
      to: product.authorName,
      subject: actualSubject,
      text: `Hi u/${product.authorName},

${message}

— The r/${subredditName} Moderation Team`,
    });

    res.json({ status: 'success', message: 'Message sent successfully' });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Failed to send message',
    });
  }
});

export default router;

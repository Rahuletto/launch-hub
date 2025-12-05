import express from 'express';
import { InitResponse, ReportReason, ProductStatus } from '../shared/types/api';
import {
  reddit,
  createServer,
  context,
  getServerPort,
  media,
} from '@devvit/web/server';
import { createPost } from './core/post';
import {
  getProductsBySubreddit,
  getProductById,
  getProductsByUser,
  upvoteProduct,
  removeUpvoteProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  updateProductStatus,
  rescheduleProduct,
  reportProduct,
  dismissReports,
  deleteReport,
  getProductsUnderReview,
} from './core/products';
import {
  getSubredditSettings,
  getEffectiveRules,
  updateSubredditSettings,
  isSubredditAdmin,
  addSubredditAdmin,
  removeSubredditAdmin,
} from './core/settings';

const checkIsModerator = async (
  subredditName: string,
  username: string
): Promise<boolean> => {
  try {
    const subreddit = await reddit.getSubredditByName(subredditName);
    const mods = subreddit.getModerators();
    const modsListing = await mods.all();
    return modsListing.some((mod) => mod.username === username);
  } catch (error) {
    console.error('Error checking moderator status:', error);
    return false;
  }
};

const app = express();

// Increase payload size limit for image uploads (base64 can be large)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.text({ limit: '10mb' }));

const router = express.Router();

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

      // Check if user is a moderator or admin
      let isMod = false;
      let isAdmin = false;
      if (username && subredditName) {
        isMod = await checkIsModerator(subredditName, username);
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
      console.error(`API Init Error for post ${postId}:`, error);
      const errorMessage =
        error instanceof Error
          ? `Initialization failed: ${error.message}`
          : 'Unknown error';
      res.status(400).json({ status: 'error', message: errorMessage });
    }
  }
);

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

router.post('/internal/menu/post-create', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();
    res.json({
      navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({ status: 'error', message: 'Failed to create post' });
  }
});

router.get('/api/products', async (req, res): Promise<void> => {
  const subreddit = req.query.subreddit as string;

  if (!subreddit) {
    res.status(400).json({
      status: 'error',
      message: 'subreddit query parameter is required',
    });
    return;
  }

  try {
    const products = await getProductsBySubreddit(subreddit);
    res.json(products);
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.get('/api/products/:id', async (req, res): Promise<void> => {
  const productId = req.params.id;

  try {
    const product = await getProductById(productId);
    if (!product) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }
    res.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.post('/api/products', async (req, res): Promise<void> => {
  try {
    const { subredditId, subredditName } = context;
    const username = await reddit.getCurrentUsername();

    const {
      title,
      description,
      genre,
      tags,
      readme,
      images,
      link,
      logo,
      youtubeUrl,
      launchDate,
    } = req.body as {
      title: string;
      description: string;
      genre: string;
      tags: string[];
      readme: string;
      images: string[];
      link: string;
      logo: string;
      youtubeUrl: string;
      launchDate: string;
    };

    if (!title || !description) {
      res.status(400).json({
        status: 'error',
        message: 'Title and description are required',
      });
      return;
    }

    // Determine status based on launch date
    let status: ProductStatus = 'launched';
    if (launchDate) {
      const launchDateObj = new Date(launchDate);
      const now = new Date();
      if (launchDateObj > now) {
        status = 'scheduled';
      }
    }

    const product = await createProduct({
      title,
      description,
      genre: genre || 'General',
      tags: tags || [],
      readme: readme || '',
      images: images || [],
      link: link || '',
      logo: logo || '/default-icon.png',
      youtubeUrl: youtubeUrl || '',
      launchDate: launchDate || new Date().toISOString(),
      status,
      subredditId: subredditId ?? '',
      subredditName: subredditName ?? '',
      authorId: username ?? 'anonymous',
      authorName: username ?? 'anonymous',
    });

    res.json(product);
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.post('/api/products/:id/upvote', async (req, res): Promise<void> => {
  const productId = req.params.id;

  // Safely extract userId from body
  let userId: string | undefined;
  if (req.body && typeof req.body === 'object') {
    userId = (req.body as { userId?: string }).userId;
  }

  if (!userId) {
    res.status(400).json({ status: 'error', message: 'userId is required' });
    return;
  }

  try {
    const updatedProduct = await upvoteProduct(productId, userId);
    if (!updatedProduct) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }

    res.json({
      upvotes: updatedProduct.upvotes,
      upvotedBy: updatedProduct.upvotedBy,
    });
  } catch (error) {
    console.error('Error upvoting product:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.delete('/api/products/:id/upvote', async (req, res): Promise<void> => {
  const productId = req.params.id;
  // For DELETE requests, try body first, then query params as fallback
  const body = req.body as { userId?: string } | undefined;
  const userId = body?.userId || (req.query.userId as string | undefined);

  if (!userId) {
    res.status(400).json({ status: 'error', message: 'userId is required' });
    return;
  }

  try {
    const updatedProduct = await removeUpvoteProduct(productId, userId);
    if (!updatedProduct) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }

    res.json({
      upvotes: updatedProduct.upvotes,
      upvotedBy: updatedProduct.upvotedBy,
    });
  } catch (error) {
    console.error('Error removing upvote:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// ============== Settings Endpoints ==============

// Get subreddit settings
router.get('/api/settings', async (_req, res): Promise<void> => {
  const { subredditName } = context;

  if (!subredditName) {
    res
      .status(400)
      .json({ status: 'error', message: 'subredditName is required' });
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

// Update subreddit settings (mod/admin only)
router.put('/api/settings', async (req, res): Promise<void> => {
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!subredditName || !username) {
    res
      .status(400)
      .json({ status: 'error', message: 'Authentication required' });
    return;
  }

  // Check if user is mod or admin
  const isMod = await checkIsModerator(subredditName, username);
  const isAdmin = await isSubredditAdmin(subredditName, username);

  if (!isMod && !isAdmin) {
    res
      .status(403)
      .json({ status: 'error', message: 'Moderator or admin access required' });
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

// ============== Admin Management Endpoints ==============

// Add admin (mod only)
router.post('/api/admins', async (req, res): Promise<void> => {
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!subredditName || !username) {
    res
      .status(400)
      .json({ status: 'error', message: 'Authentication required' });
    return;
  }

  // Only mods can add admins
  const isMod = await checkIsModerator(subredditName, username);
  if (!isMod) {
    res
      .status(403)
      .json({ status: 'error', message: 'Moderator access required' });
    return;
  }

  try {
    const { adminUsername } = req.body as { adminUsername: string };

    if (!adminUsername) {
      res
        .status(400)
        .json({ status: 'error', message: 'adminUsername is required' });
      return;
    }

    const settings = await addSubredditAdmin(
      subredditName,
      adminUsername,
      username
    );
    res.json(settings);
  } catch (error) {
    console.error('Error adding admin:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Remove admin (mod only)
router.delete('/api/admins/:adminUsername', async (req, res): Promise<void> => {
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();
  const adminUsername = req.params.adminUsername;

  if (!subredditName || !username) {
    res
      .status(400)
      .json({ status: 'error', message: 'Authentication required' });
    return;
  }

  // Only mods can remove admins
  const isMod = await checkIsModerator(subredditName, username);
  if (!isMod) {
    res
      .status(403)
      .json({ status: 'error', message: 'Moderator access required' });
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

// ============== User Products Endpoint ==============

router.get('/api/users/:username/products', async (req, res): Promise<void> => {
  const targetUsername = req.params.username;

  try {
    const products = await getProductsByUser(targetUsername);
    res.json(products);
  } catch (error) {
    console.error('Error fetching user products:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// ============== Product Management Endpoints ==============

// Update product (owner or mod/admin)
router.put('/api/products/:id', async (req, res): Promise<void> => {
  const productId = req.params.id;
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!username || !subredditName) {
    res
      .status(401)
      .json({ status: 'error', message: 'Authentication required' });
    return;
  }

  try {
    const product = await getProductById(productId);
    if (!product) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }

    const isMod = await checkIsModerator(subredditName, username);
    const isAdmin = await isSubredditAdmin(subredditName, username);

    // Check ownership or mod/admin status
    if (product.authorName !== username && !isMod && !isAdmin) {
      res.status(403).json({
        status: 'error',
        message: 'You can only edit your own products',
      });
      return;
    }

    const {
      title,
      description,
      genre,
      tags,
      readme,
      images,
      link,
      logo,
      youtubeUrl,
    } = req.body as {
      title?: string;
      description?: string;
      genre?: string;
      tags?: string[];
      readme?: string;
      images?: string[];
      link?: string;
      logo?: string;
      youtubeUrl?: string;
    };

    const updates: Record<string, unknown> = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (genre !== undefined) updates.genre = genre;
    if (tags !== undefined) updates.tags = tags;
    if (readme !== undefined) updates.readme = readme;
    if (images !== undefined) updates.images = images;
    if (link !== undefined) updates.link = link;
    if (logo !== undefined) updates.logo = logo;
    if (youtubeUrl !== undefined) updates.youtubeUrl = youtubeUrl;

    // If product was needing action, put it back to under_review on edit
    // This removes the 'action_required' status and lets mods review again
    if (product.status === 'action_required') {
      updates.status = 'under_review';
      updates.reviewNotes = ''; // Clear notes
    }

    const updatedProduct = await updateProduct(productId, updates);
    res.json(updatedProduct);
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Delete product (owner or mod/admin)
router.delete('/api/products/:id', async (req, res): Promise<void> => {
  const productId = req.params.id;
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!username || !subredditName) {
    res
      .status(401)
      .json({ status: 'error', message: 'Authentication required' });
    return;
  }

  try {
    const product = await getProductById(productId);
    if (!product) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }

    const isMod = await checkIsModerator(subredditName, username);
    const isAdmin = await isSubredditAdmin(subredditName, username);

    // Check ownership or mod/admin status
    if (product.authorName !== username && !isMod && !isAdmin) {
      res.status(403).json({
        status: 'error',
        message: 'You can only delete your own products',
      });
      return;
    }

    await deleteProduct(productId);
    res.json({ status: 'success', message: 'Product deleted' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Get all products for mods (Launch Queue / Manage Listing)
router.get('/api/mod/products', async (_req, res): Promise<void> => {
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!subredditName || !username) {
    res
      .status(400)
      .json({ status: 'error', message: 'Authentication required' });
    return;
  }

  const isMod = await checkIsModerator(subredditName, username);
  const isAdmin = await isSubredditAdmin(subredditName, username);

  if (!isMod && !isAdmin) {
    res
      .status(403)
      .json({ status: 'error', message: 'Moderator or admin access required' });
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

// Reschedule product launch (owner only)
router.put('/api/products/:id/reschedule', async (req, res): Promise<void> => {
  const productId = req.params.id;
  const username = await reddit.getCurrentUsername();

  if (!username) {
    res
      .status(401)
      .json({ status: 'error', message: 'Authentication required' });
    return;
  }

  try {
    const product = await getProductById(productId);
    if (!product) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }

    // Check ownership
    if (product.authorName !== username) {
      res.status(403).json({
        status: 'error',
        message: 'You can only reschedule your own products',
      });
      return;
    }

    const { launchDate } = req.body as { launchDate: string };

    if (!launchDate) {
      res
        .status(400)
        .json({ status: 'error', message: 'launchDate is required' });
      return;
    }

    const updatedProduct = await rescheduleProduct(productId, launchDate);
    res.json(updatedProduct);
  } catch (error) {
    console.error('Error rescheduling product:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Report product
router.post('/api/products/:id/report', async (req, res): Promise<void> => {
  const productId = req.params.id;
  const username = await reddit.getCurrentUsername();

  if (!username) {
    res
      .status(401)
      .json({ status: 'error', message: 'Authentication required' });
    return;
  }

  try {
    const { reason, notes } = req.body as {
      reason: ReportReason;
      notes: string;
    };

    if (!reason) {
      res.status(400).json({ status: 'error', message: 'reason is required' });
      return;
    }

    const updatedProduct = await reportProduct(
      productId,
      username,
      username,
      reason,
      notes || ''
    );
    if (!updatedProduct) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }

    res.json({ status: 'success', message: 'Report submitted' });
  } catch (error) {
    console.error('Error reporting product:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Dismiss reports (mod/admin only)
router.post('/api/mod/products/:id/dismiss-reports', async (req, res): Promise<void> => {
  const productId = req.params.id;
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!subredditName || !username) {
    res
      .status(400)
      .json({ status: 'error', message: 'Authentication required' });
    return;
  }

  const isMod = await checkIsModerator(subredditName, username);
  const isAdmin = await isSubredditAdmin(subredditName, username);

  if (!isMod && !isAdmin) {
    res
      .status(403)
      .json({ status: 'error', message: 'Moderator or admin access required' });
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

// Delete specific report (mod/admin only)
router.delete('/api/mod/products/:id/reports/:reportId', async (req, res): Promise<void> => {
  const { id: productId, reportId } = req.params;
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!subredditName || !username) {
    res
      .status(400)
      .json({ status: 'error', message: 'Authentication required' });
    return;
  }

  const isMod = await checkIsModerator(subredditName, username);
  const isAdmin = await isSubredditAdmin(subredditName, username);

  if (!isMod && !isAdmin) {
    res
      .status(403)
      .json({ status: 'error', message: 'Moderator or admin access required' });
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

// ============== Mod Review Endpoints ==============

// Get products under review (mod/admin only)
router.get('/api/mod/reviews', async (_req, res): Promise<void> => {
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!subredditName || !username) {
    res
      .status(400)
      .json({ status: 'error', message: 'Authentication required' });
    return;
  }

  const isMod = await checkIsModerator(subredditName, username);
  const isAdmin = await isSubredditAdmin(subredditName, username);

  if (!isMod && !isAdmin) {
    res
      .status(403)
      .json({ status: 'error', message: 'Moderator or admin access required' });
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

// Update product status (mod/admin only - for takedowns, approvals)
router.put('/api/mod/products/:id/status', async (req, res): Promise<void> => {
  const productId = req.params.id;
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!subredditName || !username) {
    res
      .status(400)
      .json({ status: 'error', message: 'Authentication required' });
    return;
  }

  const isMod = await checkIsModerator(subredditName, username);
  const isAdmin = await isSubredditAdmin(subredditName, username);

  if (!isMod && !isAdmin) {
    res
      .status(403)
      .json({ status: 'error', message: 'Moderator or admin access required' });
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

    const updatedProduct = await updateProductStatus(
      productId,
      status,
      reviewNotes
    );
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

app.use(router);

const port = getServerPort();
const server = createServer(app);
server.on('error', (err) => console.error(`server error; ${err.stack}`));
server.listen(port);

import { Router } from 'express';
import { reddit, context } from '@devvit/web/server';
import { ProductStatus, LaunchPeriod } from '../../shared/types/api';
import {
  getProductsBySubreddit,
  getProductById,
  getProductsByUser,
  upvoteProduct,
  removeUpvoteProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  rescheduleProduct,
  reportProduct,
  getLaunchCountsByDate,
  getTopProductsForSplash,
} from '../core/products';
import { isSubredditAdmin, getSubredditSettings, updateSubredditSettings } from '../core/settings';
import {
  getPostSettingsOrDefault,
  updatePostSettings,
  getEffectiveCategoriesForPost,
  getEffectiveTagsForPost,
  toggleCategoryForPost,
  toggleTagForPost,
  addCategoryFromPost,
  addTagFromPost,
} from '../core/postSettings';
import { checkIsModerator } from '../utils/auth';

const router = Router();

router.get('/api/post-settings', async (_req, res): Promise<void> => {
  const { postId, subredditName } = context;

  if (!postId || !subredditName) {
    res.status(400).json({ status: 'error', message: 'Post context is required' });
    return;
  }

  try {
    const settings = await getPostSettingsOrDefault(postId, subredditName);
    const subredditSettingsData = await getSubredditSettings(subredditName);
    const effectiveCategories = await getEffectiveCategoriesForPost(postId, subredditName);
    const effectiveTags = await getEffectiveTagsForPost(postId, subredditName);

    res.json({
      ...settings,
      effectiveCategories,
      effectiveTags,
      allCategories: subredditSettingsData.categories,
      allTags: subredditSettingsData.tags,
      postCreatedAt: settings.updatedAt,
    });
  } catch (error) {
    console.error('Error fetching post settings:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.put('/api/post-settings', async (req, res): Promise<void> => {
  const { postId, subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!postId || !subredditName || !username) {
    res.status(400).json({ status: 'error', message: 'Authentication and post context required' });
    return;
  }

  const isMod = await checkIsModerator(subredditName, username);
  const isAdmin = await isSubredditAdmin(subredditName, username);

  if (!isMod && !isAdmin) {
    res.status(403).json({ status: 'error', message: 'Moderator or admin access required' });
    return;
  }

  try {
    const { title, launchPeriod } = req.body as {
      title?: string;
      launchPeriod?: LaunchPeriod;
    };

    if (!title && !launchPeriod) {
      res.status(400).json({
        status: 'error',
        message: 'At least one field (title or launchPeriod) is required',
      });
      return;
    }

    const currentSettings = await getPostSettingsOrDefault(postId, subredditName);

    const settings = await updatePostSettings(
      postId,
      subredditName,
      title ?? currentSettings.title,
      launchPeriod ?? currentSettings.launchPeriod,
      username
    );

    res.json(settings);
  } catch (error) {
    console.error('Error updating post settings:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.post('/api/post-settings/toggle-category', async (req, res): Promise<void> => {
  const { postId, subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!postId || !subredditName || !username) {
    res.status(400).json({ status: 'error', message: 'Authentication and post context required' });
    return;
  }

  const isMod = await checkIsModerator(subredditName, username);
  const isAdmin = await isSubredditAdmin(subredditName, username);

  if (!isMod && !isAdmin) {
    res.status(403).json({ status: 'error', message: 'Moderator or admin access required' });
    return;
  }

  try {
    const { category, enabled } = req.body as {
      category: string;
      enabled: boolean;
    };

    if (!category || enabled === undefined) {
      res.status(400).json({
        status: 'error',
        message: 'category and enabled fields are required',
      });
      return;
    }

    const settings = await toggleCategoryForPost(
      postId,
      subredditName,
      category,
      enabled,
      username
    );
    const effectiveCategories = await getEffectiveCategoriesForPost(postId, subredditName);
    const subredditSettingsData = await getSubredditSettings(subredditName);

    res.json({
      ...settings,
      effectiveCategories,
      allCategories: subredditSettingsData.categories,
    });
  } catch (error) {
    console.error('Error toggling category:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.post('/api/post-settings/toggle-tag', async (req, res): Promise<void> => {
  const { postId, subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!postId || !subredditName || !username) {
    res.status(400).json({ status: 'error', message: 'Authentication and post context required' });
    return;
  }

  const isMod = await checkIsModerator(subredditName, username);
  const isAdmin = await isSubredditAdmin(subredditName, username);

  if (!isMod && !isAdmin) {
    res.status(403).json({ status: 'error', message: 'Moderator or admin access required' });
    return;
  }

  try {
    const { tag, enabled } = req.body as {
      tag: string;
      enabled: boolean;
    };

    if (!tag || enabled === undefined) {
      res.status(400).json({
        status: 'error',
        message: 'tag and enabled fields are required',
      });
      return;
    }

    const settings = await toggleTagForPost(postId, subredditName, tag, enabled, username);
    const effectiveTags = await getEffectiveTagsForPost(postId, subredditName);
    const subredditSettingsData = await getSubredditSettings(subredditName);

    res.json({
      ...settings,
      effectiveTags,
      allTags: subredditSettingsData.tags,
    });
  } catch (error) {
    console.error('Error toggling tag:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.post('/api/post-settings/add-category', async (req, res): Promise<void> => {
  const { postId, subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!postId || !subredditName || !username) {
    res.status(400).json({ status: 'error', message: 'Authentication and post context required' });
    return;
  }

  const isMod = await checkIsModerator(subredditName, username);
  const isAdmin = await isSubredditAdmin(subredditName, username);

  if (!isMod && !isAdmin) {
    res.status(403).json({ status: 'error', message: 'Moderator or admin access required' });
    return;
  }

  try {
    const { category } = req.body as { category: string };

    if (!category) {
      res.status(400).json({ status: 'error', message: 'category is required' });
      return;
    }

    const settings = await addCategoryFromPost(postId, subredditName, category, username);
    const effectiveCategories = await getEffectiveCategoriesForPost(postId, subredditName);
    const subredditSettingsData = await getSubredditSettings(subredditName);

    res.json({
      ...settings,
      effectiveCategories,
      allCategories: subredditSettingsData.categories,
    });
  } catch (error) {
    console.error('Error adding category:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.post('/api/post-settings/add-tag', async (req, res): Promise<void> => {
  const { postId, subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!postId || !subredditName || !username) {
    res.status(400).json({ status: 'error', message: 'Authentication and post context required' });
    return;
  }

  const isMod = await checkIsModerator(subredditName, username);
  const isAdmin = await isSubredditAdmin(subredditName, username);

  if (!isMod && !isAdmin) {
    res.status(403).json({ status: 'error', message: 'Moderator or admin access required' });
    return;
  }

  try {
    const { tag } = req.body as { tag: string };

    if (!tag) {
      res.status(400).json({ status: 'error', message: 'tag is required' });
      return;
    }

    const settings = await addTagFromPost(postId, subredditName, tag, username);
    const effectiveTags = await getEffectiveTagsForPost(postId, subredditName);
    const subredditSettingsData = await getSubredditSettings(subredditName);

    res.json({
      ...settings,
      effectiveTags,
      allTags: subredditSettingsData.tags,
    });
  } catch (error) {
    console.error('Error adding tag:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Rename category globally and update all products
router.post('/api/settings/rename-category', async (req, res): Promise<void> => {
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
    const { oldName, newName } = req.body as { oldName: string; newName: string };

    if (!oldName || !newName) {
      res.status(400).json({ status: 'error', message: 'oldName and newName are required' });
      return;
    }

    const settings = await getSubredditSettings(subredditName);
    const sourceExists = settings.categories.some((c) => c.toLowerCase() === oldName.toLowerCase());

    if (!sourceExists) {
      res.status(404).json({ status: 'error', message: 'Category not found' });
      return;
    }

    if (settings.categories.some((c) => c.toLowerCase() === newName.toLowerCase())) {
      res
        .status(400)
        .json({ status: 'error', message: 'A category with that name already exists' });
      return;
    }

    // Update the category in settings
    const updatedCategories = settings.categories.map((c) => (c === oldName ? newName : c));
    await updateSubredditSettings(subredditName, { categories: updatedCategories });

    // Update all products with this category
    const products = await getProductsBySubreddit(subredditName, true);
    for (const product of products) {
      if (product.genre?.toLowerCase() === oldName.toLowerCase()) {
        await updateProduct(product.id, { genre: newName });
      }
    }

    res.json({ status: 'success', message: `Category renamed from "${oldName}" to "${newName}"` });
  } catch (error) {
    console.error('Error renaming category:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Delete category and optionally reassign products
router.post('/api/settings/delete-category', async (req, res): Promise<void> => {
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
    const { category, reassignTo } = req.body as { category: string; reassignTo?: string };

    if (!category) {
      res.status(400).json({ status: 'error', message: 'category is required' });
      return;
    }

    const settings = await getSubredditSettings(subredditName);
    const sourceExists = settings.categories.some(
      (c) => c.toLowerCase() === category.toLowerCase()
    );

    if (!sourceExists) {
      res.status(404).json({ status: 'error', message: 'Category not found' });
      return;
    }

    // Remove the category
    const updatedCategories = settings.categories.filter((c) => c !== category);
    await updateSubredditSettings(subredditName, { categories: updatedCategories });

    // Reassign products if specified
    if (reassignTo) {
      const products = await getProductsBySubreddit(subredditName, true);
      for (const product of products) {
        if (product.genre?.toLowerCase() === category.toLowerCase()) {
          await updateProduct(product.id, { genre: reassignTo });
        }
      }
    }

    res.json({ status: 'success', message: `Category "${category}" deleted` });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Merge category into another
router.post('/api/settings/merge-category', async (req, res): Promise<void> => {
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
    const { source, target } = req.body as { source: string; target: string };

    if (!source || !target) {
      res.status(400).json({ status: 'error', message: 'source and target are required' });
      return;
    }

    const settings = await getSubredditSettings(subredditName);
    const sourceExists = settings.categories.some((c) => c.toLowerCase() === source.toLowerCase());
    const targetExists = settings.categories.some((c) => c.toLowerCase() === target.toLowerCase());

    if (!sourceExists) {
      res.status(404).json({ status: 'error', message: 'Source category not found' });
      return;
    }

    if (!targetExists) {
      res.status(404).json({ status: 'error', message: 'Target category not found' });
      return;
    }

    // Remove the source category
    const updatedCategories = settings.categories.filter((c) => c !== source);
    await updateSubredditSettings(subredditName, { categories: updatedCategories });

    // Reassign all products from source to target
    const products = await getProductsBySubreddit(subredditName, true);
    for (const product of products) {
      if (product.genre?.toLowerCase() === source.toLowerCase()) {
        await updateProduct(product.id, { genre: target });
      }
    }

    res.json({ status: 'success', message: `Category "${source}" merged into "${target}"` });
  } catch (error) {
    console.error('Error merging category:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Rename tag globally and update all products
router.post('/api/settings/rename-tag', async (req, res): Promise<void> => {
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
    const { oldName, newName } = req.body as { oldName: string; newName: string };

    if (!oldName || !newName) {
      res.status(400).json({ status: 'error', message: 'oldName and newName are required' });
      return;
    }

    const settings = await getSubredditSettings(subredditName);
    const sourceExists = settings.tags.some((t) => t.toLowerCase() === oldName.toLowerCase());

    if (!sourceExists) {
      res.status(404).json({ status: 'error', message: 'Tag not found' });
      return;
    }

    if (settings.tags.some((t) => t.toLowerCase() === newName.toLowerCase())) {
      res.status(400).json({ status: 'error', message: 'A tag with that name already exists' });
      return;
    }

    // Update the tag in settings
    const updatedTags = settings.tags.map((t) => (t === oldName ? newName : t));
    await updateSubredditSettings(subredditName, { tags: updatedTags });

    // Update all products with this tag
    const products = await getProductsBySubreddit(subredditName, true);
    for (const product of products) {
      if (product.tags?.some((t) => t.toLowerCase() === oldName.toLowerCase())) {
        const updatedProductTags = product.tags.map((t) =>
          t.toLowerCase() === oldName.toLowerCase() ? newName : t
        );
        await updateProduct(product.id, { tags: updatedProductTags });
      }
    }

    res.json({ status: 'success', message: `Tag renamed from "${oldName}" to "${newName}"` });
  } catch (error) {
    console.error('Error renaming tag:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Delete tag and remove from products
router.post('/api/settings/delete-tag', async (req, res): Promise<void> => {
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
    const { tag } = req.body as { tag: string };

    if (!tag) {
      res.status(400).json({ status: 'error', message: 'tag is required' });
      return;
    }

    const settings = await getSubredditSettings(subredditName);
    const sourceExists = settings.tags.some((t) => t.toLowerCase() === tag.toLowerCase());

    if (!sourceExists) {
      res.status(404).json({ status: 'error', message: 'Tag not found' });
      return;
    }

    // Remove the tag from settings
    const updatedTags = settings.tags.filter((t) => t !== tag);
    await updateSubredditSettings(subredditName, { tags: updatedTags });

    // Remove the tag from all products
    const products = await getProductsBySubreddit(subredditName, true);
    for (const product of products) {
      if (product.tags?.some((t) => t.toLowerCase() === tag.toLowerCase())) {
        const updatedProductTags = product.tags.filter(
          (t) => t.toLowerCase() !== tag.toLowerCase()
        );
        await updateProduct(product.id, { tags: updatedProductTags });
      }
    }

    res.json({ status: 'success', message: `Tag "${tag}" deleted` });
  } catch (error) {
    console.error('Error deleting tag:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Merge tag into another
router.post('/api/settings/merge-tag', async (req, res): Promise<void> => {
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
    const { source, target } = req.body as { source: string; target: string };

    if (!source || !target) {
      res.status(400).json({ status: 'error', message: 'source and target are required' });
      return;
    }

    const settings = await getSubredditSettings(subredditName);
    const sourceExists = settings.tags.some((t) => t.toLowerCase() === source.toLowerCase());
    const targetExists = settings.tags.some((t) => t.toLowerCase() === target.toLowerCase());

    if (!sourceExists) {
      res.status(404).json({ status: 'error', message: 'Source tag not found' });
      return;
    }

    if (!targetExists) {
      res.status(404).json({ status: 'error', message: 'Target tag not found' });
      return;
    }

    // Remove the source tag
    const updatedTags = settings.tags.filter((t) => t !== source);
    await updateSubredditSettings(subredditName, { tags: updatedTags });

    // Reassign products: replace source tag with target tag
    const products = await getProductsBySubreddit(subredditName, true);
    for (const product of products) {
      const lowerSource = source.toLowerCase();
      const lowerTarget = target.toLowerCase();
      if (product.tags?.some((t) => t.toLowerCase() === lowerSource)) {
        const updatedProductTags = product.tags
          .filter((t) => t.toLowerCase() !== lowerSource)
          .concat(product.tags.some((t) => t.toLowerCase() === lowerTarget) ? [] : [target]);
        await updateProduct(product.id, { tags: updatedProductTags });
      }
    }

    res.json({ status: 'success', message: `Tag "${source}" merged into "${target}"` });
  } catch (error) {
    console.error('Error merging tag:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Super fast splash endpoint - minimal data only
router.get('/api/splash', async (req, res): Promise<void> => {
  const subreddit = req.query.subreddit as string;

  if (!subreddit) {
    res.status(400).json({ status: 'error', message: 'subreddit query parameter is required' });
    return;
  }

  try {
    const result = await getTopProductsForSplash(subreddit, 3);
    res.json(result);
  } catch (error) {
    console.error('Error fetching splash data:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.get('/api/products', async (req, res): Promise<void> => {
  const subreddit = req.query.subreddit as string;
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : undefined;
  const sort = req.query.sort as string | undefined;
  const status = req.query.status as string | undefined;

  if (!subreddit) {
    res.status(400).json({
      status: 'error',
      message: 'subreddit query parameter is required',
    });
    return;
  }

  try {
    let products = await getProductsBySubreddit(subreddit);

    // Filter by status if specified
    if (status) {
      products = products.filter((p) => p.status === status);
    }

    // Sort by upvotes if specified
    if (sort === 'upvotes') {
      products = [...products].sort((a, b) => b.upvotes - a.upvotes);
    }

    // Limit results if specified
    if (limit && limit > 0) {
      products = products.slice(0, limit);
    }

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

    const { title, description, genre, tags, readme, images, link, logo, launchDate } =
      req.body as {
        title: string;
        description: string;
        genre: string;
        tags: string[];
        readme: string;
        images: string[];
        link: string;
        logo: string;
        launchDate: string;
      };

    if (!title || !description) {
      res.status(400).json({
        status: 'error',
        message: 'Title and description are required',
      });
      return;
    }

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

router.put('/api/products/:id', async (req, res): Promise<void> => {
  const productId = req.params.id;
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!username || !subredditName) {
    res.status(401).json({ status: 'error', message: 'Authentication required' });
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

    if (product.authorName !== username && !isMod && !isAdmin) {
      res.status(403).json({
        status: 'error',
        message: 'You can only edit your own products',
      });
      return;
    }

    const { title, description, genre, tags, readme, images, link, logo } = req.body as {
      title?: string;
      description?: string;
      genre?: string;
      tags?: string[];
      readme?: string;
      images?: string[];
      link?: string;
      logo?: string;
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

    if (product.status === 'action_required') {
      updates.status = 'under_review';
      updates.reviewNotes = '';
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

router.delete('/api/products/:id', async (req, res): Promise<void> => {
  const productId = req.params.id;
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!username || !subredditName) {
    res.status(401).json({ status: 'error', message: 'Authentication required' });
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

router.put('/api/products/:id/reschedule', async (req, res): Promise<void> => {
  const productId = req.params.id;
  const { subredditName } = context;
  const username = await reddit.getCurrentUsername();

  if (!username || !subredditName) {
    res.status(401).json({ status: 'error', message: 'Authentication required' });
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

    // Allow owner, mods, or admins to reschedule
    if (product.authorName !== username && !isMod && !isAdmin) {
      res.status(403).json({
        status: 'error',
        message: 'You can only reschedule your own products',
      });
      return;
    }

    const { launchDate } = req.body as { launchDate: string };

    if (!launchDate) {
      res.status(400).json({ status: 'error', message: 'launchDate is required' });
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

router.post('/api/products/:id/report', async (req, res): Promise<void> => {
  const productId = req.params.id;
  const username = await reddit.getCurrentUsername();

  if (!username) {
    res.status(401).json({ status: 'error', message: 'Authentication required' });
    return;
  }

  try {
    const { reason, notes } = req.body as {
      reason: string;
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
      reason as never,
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

// Get launch counts per date for the date picker
router.get('/api/launch-counts', async (_req, res): Promise<void> => {
  const { subredditName } = context;

  if (!subredditName) {
    res.status(400).json({ status: 'error', message: 'Subreddit context required' });
    return;
  }

  try {
    const counts = await getLaunchCountsByDate(subredditName);
    res.json(counts);
  } catch (error) {
    console.error('Error fetching launch counts:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Fast count endpoint for splash screen
router.get('/api/products/count', async (req, res): Promise<void> => {
  const subreddit = req.query.subreddit as string;
  const status = req.query.status as string | undefined;

  if (!subreddit) {
    res.status(400).json({ status: 'error', message: 'subreddit query parameter is required' });
    return;
  }

  try {
    const products = await getProductsBySubreddit(subreddit);
    const filteredProducts = status ? products.filter((p) => p.status === status) : products;
    res.json({ count: filteredProducts.length });
  } catch (error) {
    console.error('Error fetching products count:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;

import express from 'express';
import { InitResponse } from '../shared/types/api';
import { reddit, createServer, context, getServerPort, media } from '@devvit/web/server';
import { createPost } from './core/post';
import {
  getProductsBySubreddit,
  getProductById,
  upvoteProduct,
  removeUpvoteProduct,
  createProduct,
} from './core/products';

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

      res.json({
        type: 'init',
        postId,
        username: username ?? 'anonymous',
        userAvatar,
        subredditName: subredditName ?? '',
        subredditId: subredditId ?? '',
      });
    } catch (error) {
      console.error(`API Init Error for post ${postId}:`, error);
      const errorMessage =
        error instanceof Error ? `Initialization failed: ${error.message}` : 'Unknown error';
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
    res.status(400).json({ status: 'error', message: 'subreddit query parameter is required' });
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

    const { title, description, genre, tags, readme, images, link, logo } = req.body as {
      title: string;
      description: string;
      genre: string;
      tags: string[];
      readme: string;
      images: string[];
      link: string;
      logo: string;
    };

    if (!title || !description) {
      res.status(400).json({ status: 'error', message: 'Title and description are required' });
      return;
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

router.post('/api/upload-image', async (req, res): Promise<void> => {
  const { imageData } = req.body as { imageData?: string };

  if (!imageData) {
    res.status(400).json({ status: 'error', message: 'imageData is required' });
    return;
  }

  try {
    // Determine media type from data URL
    const getMediaType = (dataUrl: string): 'gif' | 'image' | 'video' => {
      if (dataUrl.includes('data:image/gif')) return 'gif';
      if (dataUrl.includes('data:video/')) return 'video';
      return 'image';
    };

    const mediaType = getMediaType(imageData);

    // Upload to Reddit using media API
    const mediaResponse = await media.upload({
      url: imageData, // Data URL works with media.upload
      type: mediaType,
    });

    res.json({
      status: 'success',
      url: mediaResponse.mediaUrl,
      mediaId: mediaResponse.mediaId,
    });
  } catch (error) {
    console.error('Image upload error:', error);
    res.status(500).json({
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

router.get('/api/image-proxy', async (req, res): Promise<void> => {
  const imageUrl = req.query.url as string;

  if (!imageUrl) {
    res.status(400).json({ status: 'error', message: 'url query parameter is required' });
    return;
  }

  if (imageUrl.startsWith('/') || imageUrl.startsWith('./')) {
    res.redirect(imageUrl);
    return;
  }

  try {
    const url = new URL(imageUrl);
    const allowedProtocols = ['http:', 'https:'];
    if (!allowedProtocols.includes(url.protocol)) {
      res.status(400).json({ status: 'error', message: 'Invalid URL protocol' });
      return;
    }

    const redditDomains = ['www.redditstatic.com', 'i.redd.it', 'preview.redd.it', 'reddit.com'];
    if (redditDomains.some((domain) => url.hostname.includes(domain))) {
      res.redirect(imageUrl);
      return;
    }

    // Determine media type from URL
    const getMediaType = (url: string): 'gif' | 'image' | 'video' => {
      const pathname = url.toLowerCase();
      if (pathname.includes('.gif')) return 'gif';
      if (pathname.includes('.mp4') || pathname.includes('.webm')) return 'video';
      return 'image';
    };

    const mediaType = getMediaType(imageUrl);

    const mediaResponse = await media.upload({
      url: imageUrl,
      type: mediaType,
    });

    res.json({
      status: 'success',
      mediaId: mediaResponse.mediaId,
      url: mediaResponse.mediaUrl,
    });
  } catch (error) {
    console.error('Image proxy error:', error);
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

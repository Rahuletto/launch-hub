import { ProductData } from '../../shared/types/api';
import { redis } from '@devvit/web/server';

const PRODUCTS_KEY_PREFIX = 'product:';
const SUBREDDIT_PRODUCTS_KEY_PREFIX = 'subreddit:products:';

// Helper to generate product key
const getProductKey = (id: string): string => `${PRODUCTS_KEY_PREFIX}${id}`;

// Helper to generate subreddit products list key
const getSubredditProductsKey = (subredditName: string): string =>
  `${SUBREDDIT_PRODUCTS_KEY_PREFIX}${subredditName}`;

// Generate unique product ID
const generateProductId = (): string => {
  return `prod_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

export const getProductsBySubreddit = async (subredditName: string): Promise<ProductData[]> => {
  const subredditKey = getSubredditProductsKey(subredditName);
  const productIdsJson = await redis.get(subredditKey);

  if (!productIdsJson) {
    return [];
  }

  const productIds: string[] = JSON.parse(productIdsJson);

  const products: ProductData[] = [];
  for (const productId of productIds) {
    const productKey = getProductKey(productId);
    const productData = await redis.get(productKey);
    if (productData) {
      products.push(JSON.parse(productData) as ProductData);
    }
  }

  // Sort by upvotes descending, then by createdAt descending
  return products.sort((a, b) => {
    if (b.upvotes !== a.upvotes) {
      return b.upvotes - a.upvotes;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
};

export const getProductById = async (id: string): Promise<ProductData | null> => {
  const productKey = getProductKey(id);
  const productData = await redis.get(productKey);
  return productData ? (JSON.parse(productData) as ProductData) : null;
};

export const createProduct = async (
  productData: Omit<ProductData, 'id' | 'createdAt' | 'updatedAt' | 'upvotes' | 'upvotedBy'>
): Promise<ProductData> => {
  const now = new Date().toISOString();
  const product: ProductData = {
    ...productData,
    id: generateProductId(),
    upvotes: 0,
    upvotedBy: [],
    createdAt: now,
    updatedAt: now,
  };

  const productKey = getProductKey(product.id);
  const subredditKey = getSubredditProductsKey(product.subredditName);

  // Store product
  await redis.set(productKey, JSON.stringify(product));

  // Get existing product IDs for subreddit
  const existingIdsJson = await redis.get(subredditKey);
  const existingIds: string[] = existingIdsJson ? JSON.parse(existingIdsJson) : [];

  // Add new product ID to the list
  existingIds.push(product.id);
  await redis.set(subredditKey, JSON.stringify(existingIds));

  return product;
};

export const upvoteProduct = async (
  productId: string,
  userId: string
): Promise<ProductData | null> => {
  const product = await getProductById(productId);
  if (!product) return null;

  if (!product.upvotedBy.includes(userId)) {
    product.upvotedBy.push(userId);
    product.upvotes = product.upvotedBy.length;
    product.updatedAt = new Date().toISOString();

    const productKey = getProductKey(productId);
    await redis.set(productKey, JSON.stringify(product));
  }

  return product;
};

export const removeUpvoteProduct = async (
  productId: string,
  userId: string
): Promise<ProductData | null> => {
  const product = await getProductById(productId);
  if (!product) return null;

  const index = product.upvotedBy.indexOf(userId);
  if (index > -1) {
    product.upvotedBy.splice(index, 1);
    product.upvotes = product.upvotedBy.length;
    product.updatedAt = new Date().toISOString();

    const productKey = getProductKey(productId);
    await redis.set(productKey, JSON.stringify(product));
  }

  return product;
};

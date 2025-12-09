import { ProductData, ProductStatus, Report, ReportReason } from '../../shared/types/api';
import { redis } from '@devvit/web/server';

const PRODUCTS_KEY_PREFIX = 'product:';
const SUBREDDIT_PRODUCTS_KEY_PREFIX = 'subreddit:products:';
const USER_PRODUCTS_KEY_PREFIX = 'user:products:';

// Helper to generate product key
const getProductKey = (id: string): string => `${PRODUCTS_KEY_PREFIX}${id}`;

// Helper to generate subreddit products list key
const getSubredditProductsKey = (subredditName: string): string =>
  `${SUBREDDIT_PRODUCTS_KEY_PREFIX}${subredditName}`;

// Helper to generate user products list key
const getUserProductsKey = (username: string): string =>
  `${USER_PRODUCTS_KEY_PREFIX}${username}`;

// Generate unique product ID
const generateProductId = (): string => {
  return `prod_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

// Generate unique report ID
const generateReportId = (): string => {
  return `report_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

// Check if a product should be visible (launched and not removed/under_review)
const isProductVisible = (product: ProductData): boolean => {
  // Only show launched products, or scheduled products that have passed their launch date
  if (
    product.status === 'removed' ||
    product.status === 'under_review' ||
    product.status === 'action_required'
  ) {
    return false;
  }

  if (product.status === 'scheduled' && product.launchDate) {
    const now = new Date();
    const launchDate = new Date(product.launchDate);
    // Auto-launch if launch date has passed
    return launchDate <= now;
  }

  return product.status === 'launched';
};

// Automatically flip scheduled products to launched when their launch date has passed
const autoUpdateLaunchStatus = async (product: ProductData): Promise<ProductData> => {
  if (product.status !== 'scheduled' || !product.launchDate) {
    return product;
  }

  const launchDate = new Date(product.launchDate);
  if (Number.isNaN(launchDate.getTime()) || launchDate > new Date()) {
    return product;
  }

  const updatedProduct: ProductData = {
    ...product,
    status: 'launched',
    updatedAt: new Date().toISOString(),
  };

  const productKey = getProductKey(product.id);
  await redis.set(productKey, JSON.stringify(updatedProduct));

  return updatedProduct;
};

export const getProductsBySubreddit = async (
  subredditName: string,
  includeAll = false
): Promise<ProductData[]> => {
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
      let product = JSON.parse(productData) as ProductData;
      product = await autoUpdateLaunchStatus(product);
      // Filter by visibility unless includeAll is true (for mod/admin views)
      if (includeAll || isProductVisible(product)) {
        products.push(product);
      }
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

// Get products by username
export const getProductsByUser = async (username: string): Promise<ProductData[]> => {
  const userKey = getUserProductsKey(username);
  const productIdsJson = await redis.get(userKey);

  if (!productIdsJson) {
    return [];
  }

  const productIds: string[] = JSON.parse(productIdsJson);

  const products: ProductData[] = [];
  for (const productId of productIds) {
    const productKey = getProductKey(productId);
    const productData = await redis.get(productKey);
    if (productData) {
      const product = await autoUpdateLaunchStatus(JSON.parse(productData) as ProductData);
      products.push(product);
    }
  }

  // Sort by createdAt descending
  return products.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
};

export const getProductById = async (id: string): Promise<ProductData | null> => {
  const productKey = getProductKey(id);
  const productData = await redis.get(productKey);
  if (!productData) {
    return null;
  }

  const product = JSON.parse(productData) as ProductData;
  return autoUpdateLaunchStatus(product);
};

export const createProduct = async (
  productData: Omit<ProductData, 'id' | 'createdAt' | 'updatedAt' | 'upvotes' | 'upvotedBy' | 'reports' | 'reviewNotes'>
): Promise<ProductData> => {
  const now = new Date().toISOString();
  const product: ProductData = {
    ...productData,
    id: generateProductId(),
    upvotes: 0,
    upvotedBy: [],
    reports: [],
    reviewNotes: '',
    createdAt: now,
    updatedAt: now,
  };

  const productKey = getProductKey(product.id);
  const subredditKey = getSubredditProductsKey(product.subredditName);
  const userKey = getUserProductsKey(product.authorName);

  // Store product
  await redis.set(productKey, JSON.stringify(product));

  // Get existing product IDs for subreddit
  const existingSubredditIdsJson = await redis.get(subredditKey);
  const existingSubredditIds: string[] = existingSubredditIdsJson
    ? JSON.parse(existingSubredditIdsJson)
    : [];

  // Add new product ID to the subreddit list
  existingSubredditIds.push(product.id);
  await redis.set(subredditKey, JSON.stringify(existingSubredditIds));

  // Get existing product IDs for user
  const existingUserIdsJson = await redis.get(userKey);
  const existingUserIds: string[] = existingUserIdsJson ? JSON.parse(existingUserIdsJson) : [];

  // Add new product ID to the user list
  existingUserIds.push(product.id);
  await redis.set(userKey, JSON.stringify(existingUserIds));

  return product;
};

// Update a product
export const updateProduct = async (
  productId: string,
  updates: Partial<
    Omit<ProductData, 'id' | 'createdAt' | 'subredditId' | 'subredditName' | 'authorId' | 'authorName'>
  >
): Promise<ProductData | null> => {
  const product = await getProductById(productId);
  if (!product) return null;

  const updatedProduct: ProductData = {
    ...product,
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  const productKey = getProductKey(productId);
  await redis.set(productKey, JSON.stringify(updatedProduct));

  return updatedProduct;
};

// Delete a product
export const deleteProduct = async (
  productId: string
): Promise<boolean> => {
  const product = await getProductById(productId);
  if (!product) return false;

  const productKey = getProductKey(productId);
  const subredditKey = getSubredditProductsKey(product.subredditName);
  const userKey = getUserProductsKey(product.authorName);

  // Remove from redis
  await redis.del(productKey);

  // Remove from subreddit list
  const subredditIdsJson = await redis.get(subredditKey);
  if (subredditIdsJson) {
    const subredditIds: string[] = JSON.parse(subredditIdsJson);
    const updatedIds = subredditIds.filter((id) => id !== productId);
    await redis.set(subredditKey, JSON.stringify(updatedIds));
  }

  // Remove from user list
  const userIdsJson = await redis.get(userKey);
  if (userIdsJson) {
    const userIds: string[] = JSON.parse(userIdsJson);
    const updatedIds = userIds.filter((id) => id !== productId);
    await redis.set(userKey, JSON.stringify(updatedIds));
  }

  return true;
};

// Update product status
export const updateProductStatus = async (
  productId: string,
  status: ProductStatus,
  reviewNotes?: string
): Promise<ProductData | null> => {
  const updates: Partial<ProductData> = { status };
  if (reviewNotes !== undefined) {
    updates.reviewNotes = reviewNotes;
  }
  return updateProduct(productId, updates);
};

// Reschedule product launch
export const rescheduleProduct = async (
  productId: string,
  launchDate: string
): Promise<ProductData | null> => {
  return updateProduct(productId, { launchDate, status: 'scheduled' });
};

// Report a product
export const reportProduct = async (
  productId: string,
  reporterId: string,
  reporterName: string,
  reason: ReportReason,
  notes: string
): Promise<ProductData | null> => {
  const product = await getProductById(productId);
  if (!product) return null;

  const newReport: Report = {
    id: generateReportId(),
    reporterId,
    reporterName,
    reason,
    notes,
    createdAt: new Date().toISOString(),
  };

  const currentReports = product.reports || [];
  const updatedReports = [...currentReports, newReport];

  return updateProduct(productId, { reports: updatedReports });
};

// Dismiss/Clear reports for a product
export const dismissReports = async (productId: string): Promise<ProductData | null> => {
  return updateProduct(productId, { reports: [] });
};

// Delete a specific report
export const deleteReport = async (productId: string, reportId: string): Promise<ProductData | null> => {
  const product = await getProductById(productId);
  if (!product) return null;

  const updatedReports = (product.reports || []).filter((r) => r.id !== reportId);
  return updateProduct(productId, { reports: updatedReports });
};

// Get products under review (for mod/admin)
export const getProductsUnderReview = async (
  subredditName: string
): Promise<ProductData[]> => {
  const allProducts = await getProductsBySubreddit(subredditName, true);
  return allProducts.filter(
    (p) => p.status === 'under_review' || (p.reports && p.reports.length > 0)
  );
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

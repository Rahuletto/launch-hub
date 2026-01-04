import { ProductData, ProductStatus, Report, ReportReason } from '../../shared/types/api';
import { redis } from '@devvit/web/server';

const PRODUCTS_KEY_PREFIX = 'product:';
const SUBREDDIT_PRODUCTS_KEY_PREFIX = 'subreddit:products:';
const USER_PRODUCTS_KEY_PREFIX = 'user:products:';

/**
 * Check if a launch date is in the future using PST timezone.
 * Used to determine if a product should be 'scheduled' or 'launched'.
 */
export const isLaunchDateInFuture = (launchDate: string): boolean => {
  const now = getPSTNow();
  const launch = new Date(launchDate);

  if (Number.isNaN(launch.getTime())) {
    return false;
  }

  const launchDateStr = toDateString(launch);
  const nowStr = toDateString(now);

  return launchDateStr > nowStr;
};

/**
 * Determine the correct status for a product based on its launch date.
 */
export const determineProductStatus = (launchDate: string | undefined): 'scheduled' | 'launched' => {
  if (!launchDate) {
    return 'launched';
  }
  return isLaunchDateInFuture(launchDate) ? 'scheduled' : 'launched';
};

const getProductKey = (id: string): string => `${PRODUCTS_KEY_PREFIX}${id}`;

const getSubredditProductsKey = (subredditName: string): string =>
  `${SUBREDDIT_PRODUCTS_KEY_PREFIX}${subredditName}`;

const getUserProductsKey = (username: string): string => `${USER_PRODUCTS_KEY_PREFIX}${username}`;

const generateProductId = (): string => {
  return `prod_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

const generateReportId = (): string => {
  return `report_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

const PST_OFFSET = -8;

const getPSTNow = (): Date => {
  const now = new Date();
  const utcTime = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    now.getUTCHours(),
    now.getUTCMinutes(),
    now.getUTCSeconds(),
    now.getUTCMilliseconds()
  );
  return new Date(utcTime + 3600000 * PST_OFFSET);
};

const toDateString = (date: Date): string => {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
};

const isProductVisible = (product: ProductData): boolean => {
  if (
    product.status === 'removed' ||
    product.status === 'under_review' ||
    product.status === 'action_required'
  ) {
    return false;
  }

  if (product.status === 'scheduled' && product.launchDate) {
    const now = getPSTNow();
    const launchDate = new Date(product.launchDate);
    const launchDateStr = toDateString(launchDate);
    const nowStr = toDateString(now);

    return nowStr >= launchDateStr;
  }

  return product.status === 'launched';
};

const autoUpdateLaunchStatus = async (product: ProductData): Promise<ProductData> => {
  if (product.status !== 'scheduled' || !product.launchDate) {
    return product;
  }

  const now = getPSTNow();
  const launchDate = new Date(product.launchDate);

  if (Number.isNaN(launchDate.getTime())) {
    return product;
  }

  const launchDateStr = toDateString(launchDate);
  const nowStr = toDateString(now);

  if (nowStr < launchDateStr) {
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
      if (includeAll || isProductVisible(product)) {
        products.push(product);
      }
    }
  }

  return products.sort((a, b) => {
    if (b.upvotes !== a.upvotes) {
      return b.upvotes - a.upvotes;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
};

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

  return products.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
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
  productData: Omit<
    ProductData,
    'id' | 'createdAt' | 'updatedAt' | 'upvotes' | 'upvotedBy' | 'reports' | 'reviewNotes'
  >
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

  await redis.set(productKey, JSON.stringify(product));

  const existingSubredditIdsJson = await redis.get(subredditKey);
  const existingSubredditIds: string[] = existingSubredditIdsJson
    ? JSON.parse(existingSubredditIdsJson)
    : [];

  existingSubredditIds.push(product.id);
  await redis.set(subredditKey, JSON.stringify(existingSubredditIds));

  const existingUserIdsJson = await redis.get(userKey);
  const existingUserIds: string[] = existingUserIdsJson ? JSON.parse(existingUserIdsJson) : [];

  existingUserIds.push(product.id);
  await redis.set(userKey, JSON.stringify(existingUserIds));

  return product;
};

export const updateProduct = async (
  productId: string,
  updates: Partial<
    Omit<
      ProductData,
      'id' | 'createdAt' | 'subredditId' | 'subredditName' | 'authorId' | 'authorName'
    >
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

export const deleteProduct = async (productId: string): Promise<boolean> => {
  const product = await getProductById(productId);
  if (!product) return false;

  const productKey = getProductKey(productId);
  const subredditKey = getSubredditProductsKey(product.subredditName);
  const userKey = getUserProductsKey(product.authorName);

  await redis.del(productKey);

  const subredditIdsJson = await redis.get(subredditKey);
  if (subredditIdsJson) {
    const subredditIds: string[] = JSON.parse(subredditIdsJson);
    const updatedIds = subredditIds.filter((id) => id !== productId);
    await redis.set(subredditKey, JSON.stringify(updatedIds));
  }

  const userIdsJson = await redis.get(userKey);
  if (userIdsJson) {
    const userIds: string[] = JSON.parse(userIdsJson);
    const updatedIds = userIds.filter((id) => id !== productId);
    await redis.set(userKey, JSON.stringify(updatedIds));
  }

  return true;
};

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

export const rescheduleProduct = async (
  productId: string,
  launchDate: string
): Promise<ProductData | null> => {
  return updateProduct(productId, { launchDate, status: 'scheduled' });
};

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

export const dismissReports = async (productId: string): Promise<ProductData | null> => {
  return updateProduct(productId, { reports: [] });
};

export const deleteReport = async (
  productId: string,
  reportId: string
): Promise<ProductData | null> => {
  const product = await getProductById(productId);
  if (!product) return null;

  const updatedReports = (product.reports || []).filter((r) => r.id !== reportId);
  return updateProduct(productId, { reports: updatedReports });
};

export const getProductsUnderReview = async (subredditName: string): Promise<ProductData[]> => {
  const allProducts = await getProductsBySubreddit(subredditName, true);
  return allProducts.filter(
    (p) =>
      p.status !== 'removed' && (p.status === 'under_review' || (p.reports && p.reports.length > 0))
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

export const getLaunchCountsByDate = async (
  subredditName: string
): Promise<Record<string, number>> => {
  const allProducts = await getProductsBySubreddit(subredditName, true);
  const counts: Record<string, number> = {};

  for (const product of allProducts) {
    if (
      product.status === 'scheduled' ||
      product.status === 'launched' ||
      product.status === 'under_review'
    ) {
      if (product.launchDate) {
        const date = new Date(product.launchDate);
        const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        counts[dateKey] = (counts[dateKey] || 0) + 1;
      }
    }
  }

  return counts;
};

type SplashProduct = {
  id: string;
  logo: string;
  title: string;
  description: string;
  upvotes: number;
  genre: string;
  tags?: string[];
};

export const getTopProductsForSplash = async (
  subredditName: string,
  limit: number = 3
): Promise<{ products: SplashProduct[]; total: number }> => {
  const subredditKey = getSubredditProductsKey(subredditName);
  const productIdsJson = await redis.get(subredditKey);

  if (!productIdsJson) {
    return { products: [], total: 0 };
  }

  const productIds: string[] = JSON.parse(productIdsJson);
  const launchedProducts: SplashProduct[] = [];
  let totalLaunched = 0;

  const now = getPSTNow();
  const todayStr = toDateString(now);

  for (const productId of productIds) {
    const productKey = getProductKey(productId);
    const productData = await redis.get(productKey);

    if (productData) {
      const product = JSON.parse(productData) as ProductData;

      if (product.status === 'launched' && product.launchDate) {
        const launchDate = new Date(product.launchDate);
        const launchDateStr = toDateString(launchDate);

        if (launchDateStr === todayStr) {
          totalLaunched++;
          launchedProducts.push({
            id: product.id,
            logo: product.logo,
            title: product.title,
            description: product.description,
            upvotes: product.upvotes,
            genre: product.genre || 'General',
            tags: product.tags,
          });
        }
      }
    }
  }

  launchedProducts.sort((a, b) => b.upvotes - a.upvotes);

  return {
    products: launchedProducts.slice(0, limit),
    total: totalLaunched,
  };
};

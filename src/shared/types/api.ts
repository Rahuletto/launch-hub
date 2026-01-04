export type InitResponse = {
  type: 'init';
  postId: string;
  username: string;
  userAvatar: string | null;
  subredditName: string;
  subredditId: string;
  isMod: boolean;
  isAdmin: boolean;
};

export const DEFAULT_PRODUCT_LOGO = '/default-icon.png';

export const DEFAULT_RULES = [
  'You must be the product owner, creator, or have explicit permission to submit on their behalf',
  'Submissions must be directly relevant to the subreddit and its audience. No NSFW, illegal, deceptive, or otherwise inappropriate content.',
  'All product details must be accurate and honestly represented. Misleading claims, fake metrics, or false positioning are not allowed.',
  'Repeated or duplicate submissions of the same product (including minor variations) are not allowed',
  'Moderators reserve the right to remove any submission that violates the spirit of the community or these rules, even if not explicitly listed.',
];

export type ProductStatus =
  | 'draft'
  | 'scheduled'
  | 'launched'
  | 'under_review'
  | 'removed'
  | 'action_required';

export const REPORT_REASONS = [
  'Spam or misleading content',
  'Not a real product',
  'Duplicate submission',
  'Inappropriate content',
  'Broken or invalid links',
  'Copyright/trademark violation',
  'Other',
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

export type Report = {
  id: string;
  reporterId: string;
  reporterName: string;
  reason: ReportReason;
  notes: string;
  createdAt: string;
};

export type ProductData = {
  id: string;
  title: string;
  description: string;
  upvotes: number;
  upvotedBy: string[];
  genre: string;
  tags: string[];
  readme: string;
  images: string[];
  link: string;
  logo: string;
  launchDate: string;
  status: ProductStatus;
  reports: Report[];
  reviewNotes: string;
  subredditId: string;
  subredditName: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
};

export type Product = ProductData;

export type SubredditSettings = {
  subredditName: string;
  rules: string[] | null;
  categories: string[];
  tags: string[];
  admins: string[];
  installer: string | null;
  updatedAt: string;
};

export type UserRole = {
  username: string;
  role: 'admin';
  addedBy: string;
  addedAt: string;
};

export const LAUNCH_PERIODS = ['daily', 'weekly'] as const;
export type LaunchPeriod = (typeof LAUNCH_PERIODS)[number];

export const LAUNCH_PERIOD_LABELS: Record<LaunchPeriod, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
};

export type PostSettings = {
  postId: string;
  subredditName: string;
  title: string;
  launchPeriod: LaunchPeriod;
  enabledCategories: string[] | null;
  enabledTags: string[] | null;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
};

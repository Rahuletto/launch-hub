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

// Default predefined rules (used when subreddit hasn't set custom rules)
export const DEFAULT_RULES = [
  'Products must be your own creation or you must have permission to submit',
  'No spam, scams, or misleading content',
  'Provide accurate descriptions and working links',
  'Be respectful in all interactions',
  'No duplicate submissions',
];

export type ProductStatus = 'draft' | 'scheduled' | 'launched' | 'under_review' | 'removed' | 'action_required';

// Predefined report reasons for Devvit form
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
  upvotedBy: string[]; // Array of user IDs who upvoted
  genre: string;
  tags: string[];
  readme: string;
  images: string[];
  link: string;
  logo: string; // Default: DEFAULT_PRODUCT_LOGO
  youtubeUrl: string;
  launchDate: string; // ISO date string for scheduled launch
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

// Keep Product as alias for backward compatibility
export type Product = ProductData;

export type SubredditSettings = {
  subredditName: string;
  rules: string[] | null; // null = use DEFAULT_RULES
  categories: string[];
  tags: string[];
  admins: string[]; // usernames who can manage listings (not Reddit mods)
  updatedAt: string;
};

export type UserRole = {
  username: string;
  role: 'admin';
  addedBy: string;
  addedAt: string;
};

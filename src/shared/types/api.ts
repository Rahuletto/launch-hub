export type InitResponse = {
  type: 'init';
  postId: string;
  username: string;
  userAvatar: string | null;
  subredditName: string;
  subredditId: string;
};

export const DEFAULT_PRODUCT_LOGO = '/default-icon.png';

export type Product = {
  id: string;
  title: string;
  description: string;
  upvotes: number;
  genre: string;
  tags: string[];
  readme: string;
  images: string[];
  link: string;
  logo: string; // Default: DEFAULT_PRODUCT_LOGO
  subredditId: string;
  subredditName: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
};

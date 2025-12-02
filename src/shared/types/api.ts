export type InitResponse = {
  type: 'init';
  postId: string;
  username: string;
  userAvatar: string | null;
  subredditName: string;
  subredditId: string;
};

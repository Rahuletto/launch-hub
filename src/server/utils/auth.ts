import { reddit } from '@devvit/web/server';

export const checkIsModerator = async (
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

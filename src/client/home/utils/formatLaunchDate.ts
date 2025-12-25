/**
 * Get the ISO week number for a given date
 */
export const getWeekNumber = (date: Date): number => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
};

/**
 * Format a launch date based on the launch period setting
 * - For weekly mode: shows "Week X" (e.g., "Week 52")
 * - For daily mode: shows the full date (e.g., "December 24, 2024")
 */
export const formatLaunchDate = (
  launchDate: string | Date,
  launchPeriod: 'daily' | 'weekly'
): string => {
  const date = new Date(launchDate);

  if (launchPeriod === 'weekly') {
    return `Week ${getWeekNumber(date)}`;
  }

  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
};

/**
 * Format a launch date in short format based on the launch period setting
 * - For weekly mode: shows "W52" (short week format)
 * - For daily mode: shows "Dec 24, 2024"
 */
export const formatLaunchDateShort = (
  launchDate: string | Date,
  launchPeriod: 'daily' | 'weekly'
): string => {
  const date = new Date(launchDate);

  if (launchPeriod === 'weekly') {
    return `W${getWeekNumber(date)}`;
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

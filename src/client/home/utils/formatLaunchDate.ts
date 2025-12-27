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
 * Get the ISO week year for a given date.
 * The ISO week year may differ from the calendar year for dates near year boundaries.
 * For example, December 30, 2025 is in Week 1 of 2026.
 */
export const getISOWeekYear = (date: Date): number => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  // Move to Thursday of the same week (ISO weeks are defined by their Thursday)
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  return d.getUTCFullYear();
};

/**
 * Format a launch date based on the launch period setting
 * - For weekly mode: shows "Week X, YYYY" (e.g., "Week 1, 2026")
 * - For daily mode: shows the full date (e.g., "December 24, 2024")
 */
export const formatLaunchDate = (
  launchDate: string | Date,
  launchPeriod: 'daily' | 'weekly'
): string => {
  const date = new Date(launchDate);

  if (launchPeriod === 'weekly') {
    return `Week ${getWeekNumber(date)}, ${getISOWeekYear(date)}`;
  }

  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
};

/**
 * Format a launch date in short format based on the launch period setting
 * - For weekly mode: shows "W1 '26" (short week format with ISO week year)
 * - For daily mode: shows "Dec 24, 2024"
 */
export const formatLaunchDateShort = (
  launchDate: string | Date,
  launchPeriod: 'daily' | 'weekly'
): string => {
  const date = new Date(launchDate);

  if (launchPeriod === 'weekly') {
    return `W${getWeekNumber(date)} '${String(getISOWeekYear(date)).slice(2)}`;
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

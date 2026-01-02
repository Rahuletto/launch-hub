export const getWeekNumber = (date: Date): number => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
};

export const getISOWeekYear = (date: Date): number => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  return d.getUTCFullYear();
};

export const formatLaunchDate = (
  launchDate: string | Date,
  launchPeriod: 'daily' | 'weekly'
): string => {
  const date = new Date(launchDate);

  if (launchPeriod === 'weekly') {
    return `Week ${getWeekNumber(date)}, ${getISOWeekYear(date)}`;
  }

  const month = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ][date.getUTCMonth()];

  return `${month} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
};

export const formatLaunchDateShort = (
  launchDate: string | Date,
  launchPeriod: 'daily' | 'weekly'
): string => {
  const date = new Date(launchDate);

  if (launchPeriod === 'weekly') {
    return `W${getWeekNumber(date)} '${String(getISOWeekYear(date)).slice(2)}`;
  }

  const month = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ][date.getUTCMonth()];

  return `${month} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
};

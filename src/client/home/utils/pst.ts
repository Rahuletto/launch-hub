export const PST_OFFSET = -8;

export const MONTHS = [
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
];

export const FULL_MONTHS = [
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
];

export const toPST = (date: Date | string | number): Date => {
  const d = new Date(date);
  const utc = d.getTime() - d.getTimezoneOffset() * 60000;
  return new Date(utc + 3600000 * PST_OFFSET);
};

export const fromPST = (pstDate: Date): Date => {
  const utc = pstDate.getTime() - 3600000 * PST_OFFSET;
  return new Date(utc + new Date().getTimezoneOffset() * 60000);
};

export const getPSTDate = (date: Date | string | number = new Date()): Date => {
  return toPST(new Date(date));
};

export const getPSTWeekStart = (date: Date | string | number): Date => {
  const d = toPST(new Date(date));
  const day = d.getUTCDate();
  const dayOfWeek = d.getUTCDay();
  const diff = day - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), diff, 0, 0, 0, 0));
};

export const getPSTWeekEnd = (date: Date | string | number): Date => {
  const start = getPSTWeekStart(date);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  end.setUTCHours(23, 59, 59, 999);
  return end;
};

export const formatPSTDateRange = (date: Date | string | number): string => {
  const start = getPSTWeekStart(date);
  const end = getPSTWeekEnd(date);
  const startMonth = MONTHS[start.getUTCMonth()];
  const startDay = start.getUTCDate();
  const endMonth = MONTHS[end.getUTCMonth()];
  const endDay = end.getUTCDate();
  return `${startMonth} ${startDay}-${endMonth} ${endDay}`;
};

export const formatPSTDate = (date: Date | string | number): string => {
  const d = toPST(new Date(date));
  return `${FULL_MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
};

export const formatPSTShortDate = (date: Date | string | number): string => {
  const d = toPST(new Date(date));
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

export const parsePSTDate = (dateStr: string): Date => {
  if (!dateStr || dateStr.length !== 10) {
    return new Date();
  }
  const year = parseInt(dateStr.substring(0, 4), 10);
  const month = parseInt(dateStr.substring(5, 7), 10) - 1;
  const day = parseInt(dateStr.substring(8, 10), 10);
  if (isNaN(year) || isNaN(month) || isNaN(day)) {
    return new Date();
  }
  return new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
};

export const toDateString = (date: Date | string | number): string => {
  const d = toPST(new Date(date));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};

export const localDateToUTCString = (localDate: Date): string => {
  const pstDate = toPST(localDate);
  return `${pstDate.getUTCFullYear()}-${String(pstDate.getUTCMonth() + 1).padStart(2, '0')}-${String(pstDate.getUTCDate()).padStart(2, '0')}`;
};

export const isSameDay = (date1: Date | string, date2: Date | string): boolean => {
  return toDateString(date1) === toDateString(date2);
};

export const isSameMonth = (date1: Date | string, date2: Date | string): boolean => {
  const d1 = toPST(new Date(date1));
  const d2 = toPST(new Date(date2));
  return d1.getUTCFullYear() === d2.getUTCFullYear() && d1.getUTCMonth() === d2.getUTCMonth();
};

export const isSameWeek = (date: Date | string, weekStart: Date): boolean => {
  const d = toPST(new Date(date));
  const start = new Date(weekStart);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  return d >= start && d <= end;
};

export const getWeekNumber = (date: Date): number => {
  const d = toPST(new Date(date));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
};

export const getCurrentWeekStart = (): Date => {
  return getPSTWeekStart(new Date());
};

export const getMonthStart = (date: Date): Date => {
  const d = toPST(new Date(date));
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 0, 0, 0, 0));
};

export const formatWeekLabel = (date: Date): string => {
  return `Week ${getWeekNumber(date)}`;
};

export const isFuture = (date: Date | string): boolean => {
  return toDateString(date) > toDateString(new Date());
};

export const isPast = (date: Date | string): boolean => {
  return toDateString(date) < toDateString(new Date());
};

export const isLaunched = (product: { launchDate?: string | null }): boolean => {
  if (!product.launchDate) return false;
  return !isFuture(product.launchDate);
};

export const filterLaunchedProducts = <T extends { launchDate?: string | null }>(
  products: T[]
): T[] => {
  return products.filter(isLaunched);
};

export const getTodayPSTString = (): string => {
  return toDateString(new Date());
};

export const getTodayUTC = (): Date => {
  return parsePSTDate(getTodayPSTString());
};

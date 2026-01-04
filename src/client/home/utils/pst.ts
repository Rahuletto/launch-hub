import { format, startOfWeek, getWeek, isValid } from 'date-fns';

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Global PST Offset: -8 hours
const PST_OFFSET_MS = 8 * 3600000;

/**
 * toPST always shifts a moment in time to its PST calendar representation.
 * It is used for both "Now" and stored timestamps.
 * 
 * To ensure a specific date (e.g. 2026-01-04) is always that date after shifting:
 * it must be stored as 2026-01-04T08:00:00.000Z.
 */
export const toPST = (date: Date | string | number | null | undefined): Date => {
  if (!date) return new Date(NaN);
  const d = new Date(date);
  if (!isValid(d)) return d;
  // Shift UTC timestamp to PST calendar timestamp
  return new Date(d.getTime() - PST_OFFSET_MS);
};

export const toDateString = (date: Date | string | number | null | undefined): string => {
  const d = toPST(date);
  if (!isValid(d)) return '';
  return d.toISOString().split('T')[0] || '';
};

export const getDateKey = (date: Date | string | number | null | undefined): string => toDateString(date);

export const getWeekKey = (date: Date | string | number | null | undefined): string => {
  const d = toPST(date);
  if (!isValid(d)) return '';
  const utcNumbersAsLocal = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const weekStart = startOfWeek(utcNumbersAsLocal, { weekStartsOn: 1 });
  const weekNum = getWeek(weekStart, { weekStartsOn: 1 });
  return `${format(weekStart, 'RRRR')}-W${String(weekNum).padStart(2, '0')}`;
};

export const getMonthKey = (date: Date | string | number | null | undefined): string => {
  const d = toPST(date);
  if (!isValid(d)) return '';
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

export const getPSTWeekStart = (date: Date | string | number | null | undefined): Date => {
  const d = toPST(date);
  if (!isValid(d)) return new Date(NaN);
  const utcNumbersAsLocal = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const sw = startOfWeek(utcNumbersAsLocal, { weekStartsOn: 1 });
  // Map back to 08:00 UTC (Midnight PST) of that Monday
  return new Date(Date.UTC(sw.getFullYear(), sw.getMonth(), sw.getDate(), 8, 0, 0, 0));
};

export const getPSTWeekEnd = (date: Date | string | number | null | undefined): Date => {
  const start = getPSTWeekStart(date);
  if (!isValid(start)) return new Date(NaN);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  end.setUTCHours(23 + 8, 59, 59, 999);
  return end;
};

export const getMonthStart = (date: Date | string | number | null | undefined): Date => {
  const d = toPST(date);
  if (!isValid(d)) return new Date(NaN);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 8, 0, 0, 0));
};

export const getWeekNumber = (date: Date | string | number | null | undefined): number => {
  const d = toPST(date);
  if (!isValid(d)) return 0;
  const utcNumbersAsLocal = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return getWeek(utcNumbersAsLocal, { weekStartsOn: 1 });
};

export const getTodayPSTString = (): string => toDateString(new Date());

export const isFuture = (date: Date | string | null | undefined): boolean => {
  if (!date) return false;
  const todayStr = getTodayPSTString();
  const dateStr = toDateString(date);
  return dateStr > todayStr;
};

export const getTodayUTC = (): Date => {
  const todayStr = getTodayPSTString();
  const [y, m, d] = todayStr.split('-').map(Number);
  // Return Midnight PST (08:00 UTC)
  return new Date(Date.UTC(y!, m! - 1, d!, 8, 0, 0, 0));
};

export const getProductDateKey = (launchDate: string | undefined | null): string | null => launchDate ? toDateString(launchDate) : null;
export const getProductWeekKey = (launchDate: string | undefined | null): string | null => launchDate ? getWeekKey(launchDate) : null;
export const getProductMonthKey = (launchDate: string | undefined | null): string | null => launchDate ? getMonthKey(launchDate) : null;

export const formatWeekLabel = (date: Date | string | number | null | undefined): string => {
  const num = getWeekNumber(date);
  return num ? `Week ${num}` : '';
};

export const formatPSTDateRange = (date: Date | string | number | null | undefined): string => {
  const d = toPST(date);
  if (!isValid(d)) return '';
  const utcNumbersAsLocal = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const start = startOfWeek(utcNumbersAsLocal, { weekStartsOn: 1 });
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return `${MONTHS[start.getMonth()]} ${start.getDate()}-${MONTHS[end.getMonth()]} ${end.getDate()}`;
};

export const formatPSTDate = (date: Date | string | number | null | undefined): string => {
  const d = toPST(date);
  if (!isValid(d)) return '';
  return `${FULL_MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
};

export const formatProductDate = (
  date: Date | string | number | null | undefined,
  period: 'daily' | 'weekly'
): string => {
  if (period === 'weekly') {
    const weekKey = getWeekKey(date); // e.g., "2026-W01"
    if (!weekKey) return '';
    // Extract year and week from the key format "YYYY-WXX"
    const [year, weekPart] = weekKey.split('-W');
    const num = parseInt(weekPart || '0', 10);
    return `Week ${num}, ${year}`;
  }
  return formatPSTDate(date);
};

export const filterLaunchedProducts = <T extends { launchDate?: string | null }>(products: T[]): T[] => {
  const todayStr = getTodayPSTString();
  return products.filter((p) => p.launchDate && toDateString(p.launchDate) <= todayStr);
};

export const parsePSTDate = (dateStr: string | null | undefined): Date => {
  if (!dateStr || typeof dateStr !== 'string') return new Date(NaN);
  const cleanStr = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
  const parts = cleanStr!.split('-');
  if (parts.length !== 3) return new Date(NaN);
  const [y, m, d] = parts.map(Number);
  if (isNaN(y!) || isNaN(m!) || isNaN(d!)) return new Date(NaN);
  // Return Midnight PST (08:00 UTC)
  return new Date(Date.UTC(y!, m! - 1, d!, 8, 0, 0, 0));
};

export const localDateToUTCString = (localDate: Date): string => {
  const dStr = toDateString(localDate);
  const [y, m, d] = dStr.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!, 8, 0, 0, 0)).toISOString();
};

export const getCurrentWeekStart = (): Date => getPSTWeekStart(new Date());

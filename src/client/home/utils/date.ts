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

export const toDateString = (date: Date | string | number): string => {
  const d = new Date(date);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};

export const localDateToUTCString = (localDate: Date): string => {
  const year = localDate.getFullYear();
  const month = localDate.getMonth();
  const day = localDate.getDate();
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

export const toDisplayDate = (date: Date | string | number): string => {
  const d = new Date(date);
  return `${FULL_MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
};

export const compareDateStrings = (a: string, b: string): number => a.localeCompare(b);

export const isSameDay = (date1: Date | string, date2: Date | string): boolean => {
  return toDateString(date1) === toDateString(date2);
};

export const isSameMonth = (date1: Date | string, date2: Date | string): boolean => {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  return d1.getUTCFullYear() === d2.getUTCFullYear() && d1.getUTCMonth() === d2.getUTCMonth();
};

export const isSameWeek = (date: Date | string, weekStart: Date): boolean => {
  const d = new Date(date);
  const start = new Date(weekStart);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  return d >= start && d <= end;
};

export const isInRange = (
  date: Date | string,
  start: Date | string,
  end: Date | string
): boolean => {
  const dateStr = toDateString(date);
  const startStr = toDateString(start);
  const endStr = toDateString(end);
  return dateStr >= startStr && dateStr <= endStr;
};

export const getWeekNumber = (date: Date): number => {
  const d = new Date(date);
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
};

export const getCurrentWeekStart = (): Date => {
  const now = new Date();
  const day = now.getUTCDay() || 7;
  const diff = now.getUTCDate() - day + (day === 0 ? -6 : 1);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), diff, 0, 0, 0, 0));
};

export const getCurrentMonthStart = (): Date => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
};

export const getWeekStart = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getUTCDay() || 7;
  const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), diff, 0, 0, 0, 0));
};

export const getWeekEnd = (date: Date): Date => {
  const start = getWeekStart(date);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  end.setUTCHours(23, 59, 59, 999);
  return end;
};

export const getMonthStart = (date: Date): Date => {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 0, 0, 0, 0));
};

export const getMonthEnd = (date: Date): Date => {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0, 23, 59, 59, 999));
};

export const formatDateRange = (start: Date, end: Date): string => {
  const startMonth = MONTHS[start.getUTCMonth()];
  const endMonth = MONTHS[end.getUTCMonth()];

  if (startMonth === endMonth) {
    return `${startMonth} ${start.getUTCDate()}-${end.getUTCDate()}`;
  }
  return `${startMonth} ${start.getUTCDate()}-${endMonth} ${end.getUTCDate()}`;
};

export const formatWeekLabel = (date: Date): string => {
  return `Week ${getWeekNumber(date)}`;
};

export const formatMonthLabel = (date: Date): string => {
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
};

export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
};

export const addMonths = (date: Date, months: number): Date => {
  const result = new Date(date);
  result.setUTCMonth(result.getUTCMonth() + months);
  return result;
};

export const getTodayString = (): string => {
  return toDateString(new Date());
};

export const isToday = (date: Date | string): boolean => {
  return isSameDay(date, new Date());
};

export const isFuture = (date: Date | string): boolean => {
  return toDateString(date) > getTodayString();
};

export const isPast = (date: Date | string): boolean => {
  return toDateString(date) < getTodayString();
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

export const minDateString = (a: string, b: string): string => (a < b ? a : b);
export const maxDateString = (a: string, b: string): string => (a > b ? a : b);

export const getTodayUTC = (): Date => {
  return new Date(
    Date.UTC(
      new Date().getUTCFullYear(),
      new Date().getUTCMonth(),
      new Date().getUTCDate(),
      0,
      0,
      0,
      0
    )
  );
};

export const toShortDate = (date: Date | string | number): string => {
  const d = new Date(date);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

export const toShortDateYear = (date: Date | string | number): string => {
  const d = new Date(date);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
};

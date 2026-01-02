export const PST_OFFSET = -8;

export const getPSTNow = (): Date => {
  const now = new Date();
  // Get current UTC time
  const utcTime = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    now.getUTCHours(),
    now.getUTCMinutes(),
    now.getUTCSeconds(),
    now.getUTCMilliseconds()
  );
  // Apply PST offset (UTC-8 in standard time, UTC-7 in daylight time)
  // For simplicity, using -8 which works for January
  return new Date(utcTime + (3600000 * PST_OFFSET));
};

export const toPSTDate = (date: Date | string | number): Date => {
  const d = new Date(date);
  const utc = d.getTime() - d.getTimezoneOffset() * 60000;
  return new Date(utc + 3600000 * PST_OFFSET);
};

export const startOfWeekPST = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
  const weekStart = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), diff, 0, 0, 0, 0));
  return toPSTDate(weekStart);
};

export const endOfWeekPST = (date: Date): Date => {
  const start = startOfWeekPST(date);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  end.setUTCHours(23, 59, 59, 999);
  return end;
};

export const startOfMonthPST = (date: Date): Date => {
  const d = new Date(date);
  const monthStart = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 0, 0, 0, 0));
  return toPSTDate(monthStart);
};

export const endOfMonthPST = (date: Date): Date => {
  const d = new Date(date);
  const monthEnd = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 23, 59, 59, 999));
  return toPSTDate(monthEnd);
};

export const formatPSTDate = (date: Date): string => {
  const d = toPSTDate(date);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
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

export const getWeekNumberPST = (date: Date): number => {
  const d = new Date(date);
  const dayNum = d.getUTCDay() || 7;
  const utcDate = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  return Math.ceil(((utcDate.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
};

export const getCurrentWeekPST = (): { start: Date; end: Date; weekNumber: number } => {
  const now = getPSTNow();
  const start = startOfWeekPST(now);
  const end = endOfWeekPST(now);
  const weekNumber = getWeekNumberPST(now);
  return { start, end, weekNumber };
};

export const getCurrentMonthPST = (): { start: Date; end: Date } => {
  const now = getPSTNow();
  const start = startOfMonthPST(now);
  const end = endOfMonthPST(now);
  return { start, end };
};

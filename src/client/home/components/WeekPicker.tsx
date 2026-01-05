import { useRef, useEffect, useMemo, useState } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa6';
import { useDatePicker } from '../context/DatePickerContext';
import { useLaunchPeriod } from '../context/AppContext';
import { useProducts } from '../context/ProductContext';
import {
  getPSTWeekStart,
  getPSTWeekEnd,
  getWeekNumber,
  MONTHS,
  FULL_MONTHS,
  getDateKey,
  getWeekKey,
  getMonthKey,
  toPST,
  getTodayPSTString,
} from '../utils/pst';
import { differenceInDays, differenceInMonths, isValid } from 'date-fns';

type ViewMode = 'daily' | 'weekly' | 'monthly';

type WeekData = {
  key: string;
  weekNumber: number;
  startDate: Date;
  label: string;
  isFuture: boolean;
  isCurrentWeek: boolean;
  isBeforeFirstProduct: boolean;
};

type DayData = {
  key: string;
  date: Date;
  day: number;
  month: string;
  isToday: boolean;
  isFuture: boolean;
  isBeforeFirstProduct: boolean;
};

type MonthData = {
  key: string;
  date: Date;
  month: string;
  year: number;
  isFuture: boolean;
  isCurrentMonth: boolean;
  isBeforeFirstProduct: boolean;
};

const FUTURE_WEEKS = 10;
const FUTURE_DAYS = 20;
const FUTURE_MONTHS = 6;

const generateWeeks = (
  today: Date,
  earliestLaunchDate: Date | null
): WeekData[] => {
  const weeks: WeekData[] = [];
  const currentWeekKey = getWeekKey(today);
  const startOfCurrentWeek = getPSTWeekStart(today);

  // Calculate padded earliest week key - allow 1 week before the earliest product
  let paddedEarliestWeekKey: string | null = null;
  if (earliestLaunchDate && isValid(earliestLaunchDate)) {
    const earliestStart = getPSTWeekStart(earliestLaunchDate);
    // Go back 1 week for padding
    const paddedStart = new Date(earliestStart);
    paddedStart.setUTCDate(paddedStart.getUTCDate() - 7);
    paddedEarliestWeekKey = getWeekKey(paddedStart);
  }

  // Calculate how many weeks to go back - use a safer calculation
  let pastWeeks = 12;
  if (earliestLaunchDate && isValid(earliestLaunchDate)) {
    const earliestStart = getPSTWeekStart(earliestLaunchDate);
    // Calculate difference in milliseconds and convert to weeks
    const msPerWeek = 7 * 24 * 60 * 60 * 1000;
    const diffMs = startOfCurrentWeek.getTime() - earliestStart.getTime();
    const diffWeeks = Math.ceil(diffMs / msPerWeek);
    pastWeeks = Math.max(12, diffWeeks + 2);
  }

  for (let i = -pastWeeks; i <= FUTURE_WEEKS; i++) {
    const weekStart = new Date(startOfCurrentWeek);
    weekStart.setUTCDate(weekStart.getUTCDate() + i * 7);
    const weekKey = getWeekKey(weekStart);
    const weekNum = getWeekNumber(weekStart);

    // A week is "before first product" if it's before the padded earliest week (1 week buffer)
    // Use string comparison which works correctly for YYYY-Www format
    const isBeforeFirstProduct = paddedEarliestWeekKey
      ? weekKey < paddedEarliestWeekKey
      : false;

    weeks.push({
      key: weekKey,
      weekNumber: weekNum,
      startDate: weekStart,
      label: `Week ${weekNum}`,
      isFuture: weekKey > currentWeekKey,
      isCurrentWeek: weekKey === currentWeekKey,
      isBeforeFirstProduct,
    });
  }
  return weeks;
};

const generateDays = (
  today: Date,
  earliestLaunchDate: Date | null
): DayData[] => {
  const days: DayData[] = [];
  const todayKey = getTodayPSTString();
  const earliestDateKey =
    earliestLaunchDate && isValid(earliestLaunchDate)
      ? getDateKey(earliestLaunchDate)
      : null;

  let pastDays = 30;
  if (earliestDateKey) {
    const diff = differenceInDays(today, earliestLaunchDate!);
    pastDays = Math.max(30, diff + 5);
  }

  for (let i = -pastDays; i <= FUTURE_DAYS; i++) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() + i);
    const dateKey = getDateKey(date);
    const pst = toPST(date);
    const isBeforeFirstProduct = earliestDateKey
      ? dateKey < earliestDateKey
      : false;

    days.push({
      key: dateKey,
      date,
      day: pst.getUTCDate(),
      month: MONTHS[pst.getUTCMonth()] || '',
      isToday: dateKey === todayKey,
      isFuture: dateKey > todayKey,
      isBeforeFirstProduct,
    });
  }
  return days;
};

const generateMonths = (
  today: Date,
  earliestLaunchDate: Date | null
): MonthData[] => {
  const months: MonthData[] = [];
  const todayPST = toPST(today);
  const currentMonthKey = getMonthKey(today);
  const earliestMonthKey =
    earliestLaunchDate && isValid(earliestLaunchDate)
      ? getMonthKey(earliestLaunchDate)
      : null;

  let pastMonths = 18;
  if (earliestMonthKey) {
    const diff = differenceInMonths(today, earliestLaunchDate!);
    pastMonths = Math.max(18, diff + 2);
  }

  for (let i = -pastMonths; i <= FUTURE_MONTHS; i++) {
    const date = new Date(todayPST);
    date.setUTCMonth(date.getUTCMonth() + i);
    date.setUTCDate(1);
    date.setUTCHours(12, 0, 0, 0);
    const realMoment = new Date(date.getTime() + 8 * 3600000);
    const monthKey = getMonthKey(realMoment);
    const pst = toPST(realMoment);
    const isBeforeFirstProduct = earliestMonthKey
      ? monthKey < earliestMonthKey
      : false;

    months.push({
      key: monthKey,
      date: realMoment,
      month: MONTHS[pst.getUTCMonth()] || '',
      year: pst.getUTCFullYear(),
      isFuture: monthKey > currentMonthKey,
      isCurrentMonth: monthKey === currentMonthKey,
      isBeforeFirstProduct,
    });
  }
  return months;
};

const formatCountdown = (launchPeriod: 'daily' | 'weekly' | null): string => {
  const now = new Date();
  const nowUTC = now.getTime();
  const todayStr = getTodayPSTString();
  const [y, m, d] = (todayStr || '').split('-').map(Number);
  if (!y || isNaN(y)) return '';

  let endTime: number;

  if (launchPeriod === 'weekly') {
    // End of week: Calculate end of current week (Sunday 11:59:59 PM PST = Monday 08:00 UTC)
    const weekEnd = getPSTWeekEnd(now);
    // Add 1ms to get to midnight Monday
    endTime = weekEnd.getTime() + 1;
  } else {
    // Daily (default): End of current day (12:00AM PST next day = 08:00 UTC next day)
    endTime = new Date(Date.UTC(y, m! - 1, d! + 1, 8, 0, 0)).getTime();
  }

  const diff = endTime - nowUTC;
  if (diff <= 0) return 'Ended';
  const daysVal = Math.floor(diff / 86400000);
  const hoursVal = Math.floor((diff % 86400000) / 3600000);
  const minutesVal = Math.floor((diff % 3600000) / 60000);
  const parts: string[] = [];
  if (daysVal > 0) parts.push(`${daysVal}d`);
  if (hoursVal > 0) parts.push(`${hoursVal}h`);
  if (minutesVal > 0 || parts.length === 0) parts.push(`${minutesVal}m`);
  return parts.join(' ');
};

export const WeekPicker = () => {
  const { viewMode, setViewMode, selectedDate, setSelectedDate } =
    useDatePicker();
  const launchPeriod = useLaunchPeriod();
  const { earliestLaunchDate } = useProducts();
  const scrollRef = useRef<HTMLDivElement>(null);

  const today = useMemo(() => new Date(), []);

  const weeks = useMemo(() => {
    const res = generateWeeks(today, earliestLaunchDate);
    const currentWeekKey = getWeekKey(today);
    return res.map((w) => ({ ...w, isFuture: w.key > currentWeekKey }));
  }, [today, earliestLaunchDate]);

  const days = useMemo(() => {
    const res = generateDays(today, earliestLaunchDate);
    const todayKey = getTodayPSTString();
    return res.map((d) => ({ ...d, isFuture: d.key > todayKey }));
  }, [today, earliestLaunchDate]);

  const months = useMemo(() => {
    const res = generateMonths(today, earliestLaunchDate);
    const currentMonthKey = getMonthKey(today);
    return res.map((m) => ({ ...m, isFuture: m.key > currentMonthKey }));
  }, [today, earliestLaunchDate]);

  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    const update = () => setCountdown(formatCountdown(launchPeriod));
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, [launchPeriod]);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current)
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -200 : 200,
        behavior: 'smooth',
      });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!scrollRef.current) return;
      const selected = scrollRef.current.querySelector(
        '[data-selected="true"]'
      );
      if (selected)
        selected.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center',
        });
    }, 150);
    return () => clearTimeout(timer);
  }, [viewMode, selectedDate, weeks, days, months]);

  const formatSelectedDate = () => {
    const selectedKey = getDateKey(selectedDate);
    const todayKey = getTodayPSTString();
    if (viewMode === 'daily') {
      if (selectedKey === todayKey) return 'Launching Today';
      const yesterday = new Date(today);
      yesterday.setUTCDate(today.getUTCDate() - 1);
      if (selectedKey === getDateKey(yesterday)) return 'Launched Yesterday';
      const pst = toPST(selectedDate);
      return `Launched on ${MONTHS[pst.getUTCMonth()]} ${pst.getUTCDate()}`;
    } else if (viewMode === 'weekly') {
      const selectedWeekKey = getWeekKey(selectedDate);
      const currentWeekKey = getWeekKey(today);
      if (selectedWeekKey === currentWeekKey) return 'Launching This Week';
      return `Launched at Week ${getWeekNumber(selectedDate)}`;
    } else {
      const selectedMonthKey = getMonthKey(selectedDate);
      const currentMonthKey = getMonthKey(today);
      if (selectedMonthKey === currentMonthKey) return 'Launching This Month';
      const pst = toPST(selectedDate);
      return `Launched in ${FULL_MONTHS[pst.getUTCMonth()]} ${pst.getUTCFullYear()}`;
    }
  };

  const viewModeOptions = useMemo(() => {
    const opts: { value: ViewMode; label: string }[] = [
      { value: 'daily', label: 'Daily' },
      { value: 'weekly', label: 'Weekly' },
      { value: 'monthly', label: 'Monthly' },
    ];
    return launchPeriod === 'weekly'
      ? opts.filter((o) => o.value !== 'daily')
      : opts;
  }, [launchPeriod]);

  // Show skeleton while launchPeriod is loading
  if (launchPeriod === null) {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1 border-b border-border-secondary">
          <div className="flex flex-col sm:flex-row sm:items-start py-1 sm:justify-between gap-1 border-b border-border-secondary px-5 max-sm:px-3">
            <div className="flex items-center justify-start gap-2">
              {/* Match "Launching This Week" text size */}
              <span className="text-base font-bold text-transparent bg-bg-tertiary rounded animate-pulse">
                Launching This Week
              </span>
              {/* Match "Voting ends in Xh Xm" text size */}
              <div className="text-sm text-transparent bg-bg-tertiary rounded animate-pulse">
                Voting ends in 14h 2m
              </div>
            </div>
            <div className="flex items-center gap-3 w-fit text-xs sm:text-sm">
              {/* Match viewMode buttons */}
              <span className="py-1 text-transparent bg-bg-tertiary rounded animate-pulse">
                Weekly
              </span>
              <span className="py-1 text-transparent bg-bg-tertiary rounded animate-pulse">
                Monthly
              </span>
            </div>
          </div>

          <div className="flex items-center gap-0.5 px-3 h-[32px]">
            <div className="p-1.5 opacity-30">
              <FaChevronLeft className="w-3 h-3" />
            </div>
            <div className="flex items-center gap-2 flex-1 h-full">
              {/* Match week button sizes */}
              <span className="min-w-[100px] px-2 py-1 text-sm text-transparent bg-bg-tertiary rounded-lg animate-pulse">
                Week 52
              </span>
              <span className="min-w-[100px] px-2 py-1 text-sm text-transparent bg-bg-tertiary rounded-lg animate-pulse">
                Week 1
              </span>
              <span className="min-w-[100px] px-2 py-1 text-sm text-transparent bg-bg-tertiary rounded-lg animate-pulse">
                Week 2
              </span>
              <span className="min-w-[100px] px-2 py-1 text-sm text-transparent bg-bg-tertiary rounded-lg animate-pulse">
                Week 3
              </span>
            </div>
            <div className="p-1.5 opacity-30">
              <FaChevronRight className="w-3 h-3" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1 border-b border-border-secondary">
        <div className="flex flex-col sm:flex-row sm:items-start pt-1 sm:justify-between gap-1 border-b border-border-secondary px-5 max-sm:px-3">
          <div className="flex items-center justify-start gap-2">
            <span className="text-base font-bold text-text-primary">
              {formatSelectedDate()}
            </span>
            <div className="text-sm text-text-secondary text-left sm:text-right">
              Voting {countdown === 'Ended' ? 'ended' : `ends in ${countdown}`}
            </div>
          </div>
          <div className="flex items-center gap-3 w-fit text-xs sm:text-sm">
            {viewModeOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setViewMode(opt.value)}
                className={`py-1 relative transition-all ${viewMode === opt.value ? 'text-text-primary font-medium' : 'text-text-secondary'}`}
              >
                {opt.label}
                {viewMode === opt.value && (
                  <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-10 h-[3px] bg-text-primary rounded-full" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-0.5 px-3 h-[32px]">
          <button
            onClick={() => scroll('left')}
            className="p-1.5 opacity-30 hover:opacity-100 transition-opacity"
          >
            <FaChevronLeft className="w-3 h-3" />
          </button>
          <div
            ref={scrollRef}
            className="flex items-center gap-2 overflow-x-auto scrollbar-hide flex-1 h-full snap-x snap-mandatory"
            style={{ scrollbarWidth: 'none' }}
          >
            {viewMode === 'daily' &&
              (() => {
                const groups: { month: string; items: DayData[] }[] = [];
                days.forEach((d) => {
                  if (
                    !groups.length ||
                    groups[groups.length - 1]!.month !== d.month
                  )
                    groups.push({ month: d.month, items: [] });
                  groups[groups.length - 1]!.items.push(d);
                });
                const currentMonth = MONTHS[toPST(new Date()).getUTCMonth()];
                return groups.map((g) => (
                  <div key={g.month} className="flex items-center h-full">
                    <div
                      className={`sticky left-0 z-10 bg-bg-primary px-2 h-full flex items-center font-bold text-sm ${g.month === currentMonth ? 'text-text-primary' : 'text-text-muted'}`}
                    >
                      {g.month}
                    </div>
                    {g.items.map((d) => (
                      <div
                        key={d.key}
                        className="flex flex-col items-center justify-center snap-center h-full"
                      >
                        <button
                          data-selected={getDateKey(selectedDate) === d.key}
                          disabled={d.isFuture || d.isBeforeFirstProduct}
                          onClick={() => setSelectedDate(d.date)}
                          className={`w-6 h-6 rounded-lg text-sm transition-all ${d.isFuture || d.isBeforeFirstProduct ? 'opacity-30 cursor-not-allowed' : d.isToday ? 'bg-accent/20 text-accent font-bold' : getDateKey(selectedDate) === d.key ? 'text-text-primary font-bold' : 'text-text-primary hover:bg-bg-hover'}`}
                        >
                          {d.day}
                        </button>
                        {getDateKey(selectedDate) === d.key && (
                          <span className="w-6 h-[3px] mb-[-3px] bg-text-primary rounded-full mt-0.5" />
                        )}
                      </div>
                    ))}
                  </div>
                ));
              })()}
            {viewMode === 'weekly' &&
              weeks.map((w) => (
                <div
                  key={w.key}
                  className={`flex flex-col items-center snap-center ${w.isFuture || w.isBeforeFirstProduct ? 'opacity-30' : ''}`}
                >
                  <button
                    data-selected={getWeekKey(selectedDate) === w.key}
                    disabled={w.isFuture || w.isBeforeFirstProduct}
                    onClick={() => setSelectedDate(w.startDate)}
                    className={`min-w-[100px] px-2 py-1 rounded-lg text-sm transition-all ${w.isCurrentWeek ? 'bg-accent/20 text-accent font-bold' : getWeekKey(selectedDate) === w.key ? 'text-primary font-bold' : 'text-text-primary hover:bg-bg-hover'}`}
                  >
                    {w.label}
                  </button>
                  {getWeekKey(selectedDate) === w.key && (
                    <span className="w-10 h-[3px] bg-text-primary rounded-full mt-0.5" />
                  )}
                </div>
              ))}
            {viewMode === 'monthly' &&
              months.map((m) => (
                <div
                  key={m.key}
                  className={`flex flex-col items-center snap-center ${m.isFuture || m.isBeforeFirstProduct ? 'opacity-30' : ''}`}
                >
                  <button
                    data-selected={getMonthKey(selectedDate) === m.key}
                    disabled={m.isFuture || m.isBeforeFirstProduct}
                    onClick={() => setSelectedDate(m.date)}
                    className={`min-w-[100px] px-2 py-1 rounded-lg text-sm transition-all ${m.isCurrentMonth ? 'bg-accent/20 text-accent font-bold' : getMonthKey(selectedDate) === m.key ? 'text-primary font-bold' : 'text-text-primary hover:bg-bg-hover'}`}
                  >
                    {m.month} {m.year}
                  </button>
                  {getMonthKey(selectedDate) === m.key && (
                    <span className="w-10 h-[3px] bg-text-primary rounded-full mt-0.5" />
                  )}
                </div>
              ))}
          </div>
          <button
            onClick={() => scroll('right')}
            className="p-1.5 opacity-30 hover:opacity-100 transition-opacity"
          >
            <FaChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};

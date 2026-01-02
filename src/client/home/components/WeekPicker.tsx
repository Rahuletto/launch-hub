import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa6';
import { useDatePicker } from '../context/DatePickerContext';
import { useLaunchPeriod, usePostCreatedAt } from '../context/AppContext';
import {
  toDateString,
  isSameDay,
  isSameMonth,
  isSameWeek,
  getWeekNumber,
  getWeekStart,
  formatDateRange,
  formatWeekLabel,
  MONTHS,
  FULL_MONTHS,
} from '../utils/date';

type ViewMode = 'daily' | 'weekly' | 'monthly';

type WeekData = {
  weekNumber: number;
  startDate: Date;
  endDate: Date;
  label: string;
  dateRange: string;
  isFuture: boolean;
  isCurrentWeek: boolean;
  isBeforePost: boolean;
};

type DayData = {
  date: Date;
  day: number;
  month: string;
  isToday: boolean;
  isFuture: boolean;
  isBeforePost: boolean;
};

type MonthData = {
  date: Date;
  month: string;
  year: number;
  isFuture: boolean;
  isCurrentMonth: boolean;
  isBeforePost: boolean;
};

const FUTURE_WEEKS = 10;
const FUTURE_DAYS = 10;
const PAST_DAYS = 30;
const PAST_MONTHS = 18;
const FUTURE_MONTHS = 6;

const generateWeeks = (today: Date, postCreatedAt: Date): WeekData[] => {
  const weeks: WeekData[] = [];
  const startOfCurrentWeek = getWeekStart(today);
  const startOfPostWeek = getWeekStart(postCreatedAt);

  const msInWeek = 7 * 24 * 60 * 60 * 1000;
  const weeksSincePost = Math.ceil((today.getTime() - startOfPostWeek.getTime()) / msInWeek);
  const pastWeeksToShow = Math.max(weeksSincePost, 4);

  for (let i = -pastWeeksToShow; i <= FUTURE_WEEKS; i++) {
    const weekStart = new Date(startOfCurrentWeek);
    weekStart.setUTCDate(weekStart.getUTCDate() + i * 7);

    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
    weekEnd.setUTCHours(23, 59, 59, 999);

    const isCurrentWeek = i === 0;
    const isFuture = i > 0;
    const isBeforePost = weekStart < startOfPostWeek;

    weeks.push({
      weekNumber: getWeekNumber(weekStart),
      startDate: weekStart,
      endDate: weekEnd,
      label: formatWeekLabel(weekStart),
      dateRange: formatDateRange(weekStart, weekEnd),
      isFuture,
      isCurrentWeek,
      isBeforePost,
    });
  }

  return weeks;
};

const generateDays = (today: Date, postCreatedAt: Date): DayData[] => {
  const days: DayData[] = [];
  const todayStr = toDateString(today);
  const postDateStr = toDateString(postCreatedAt);

  for (let i = -PAST_DAYS; i <= FUTURE_DAYS; i++) {
    const date = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + i)
    );
    const dateStr = toDateString(date);

    const isToday = dateStr === todayStr;
    const isFuture = dateStr > todayStr;
    const isBeforePost = dateStr < postDateStr;

    days.push({
      date,
      day: date.getUTCDate(),
      month: MONTHS[date.getUTCMonth()] || '',
      isToday,
      isFuture,
      isBeforePost,
    });
  }

  return days;
};

const generateMonths = (today: Date, postCreatedAt: Date): MonthData[] => {
  const months: MonthData[] = [];
  const currentMonth = today.getUTCMonth();
  const currentYear = today.getUTCFullYear();
  const postDateStr = toDateString(postCreatedAt);
  const todayStr = toDateString(today);

  for (let i = -PAST_MONTHS; i <= FUTURE_MONTHS; i++) {
    const date = new Date(Date.UTC(currentYear, currentMonth + i, 1));
    const dateStr = toDateString(date);

    const isFuture =
      dateStr > todayStr &&
      (date.getUTCMonth() !== currentMonth || date.getUTCFullYear() !== currentYear);
    const isCurrentMonth = i === 0;
    const isBeforePost = dateStr < postDateStr;

    months.push({
      date,
      month: MONTHS[date.getUTCMonth()] || '',
      year: date.getUTCFullYear(),
      isFuture,
      isCurrentMonth,
      isBeforePost,
    });
  }

  return months;
};

const formatCountdown = (): string => {
  const now = new Date();
  const nowUTC = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    now.getUTCHours(),
    now.getUTCMinutes(),
    now.getUTCSeconds()
  );

  const midnightUTC = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    8,
    1,
    0
  );

  const diff = midnightUTC - nowUTC;

  if (diff <= 0) return 'Ended';

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0 || parts.length === 0) parts.push(`${minutes}m`);

  return parts.join(' ');
};

export const WeekPicker = () => {
  const { viewMode, setViewMode, selectedDate, setSelectedDate } = useDatePicker();
  const launchPeriod = useLaunchPeriod();
  const postCreatedAt = usePostCreatedAt();
  const scrollRef = useRef<HTMLDivElement>(null);

  const postDate = useMemo(() => new Date(postCreatedAt), [postCreatedAt]);
  const today = useMemo(() => new Date(), []);

  const [weeks, setWeeks] = useState(() => generateWeeks(today, postDate));
  const [days, setDays] = useState(() => generateDays(today, postDate));
  const [months, setMonths] = useState(() => generateMonths(today, postDate));
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    const currentToday = new Date();
    setWeeks(generateWeeks(currentToday, postDate));
    setDays(generateDays(currentToday, postDate));
    setMonths(generateMonths(currentToday, postDate));
  }, [postDate]);

  const updateCountdown = useCallback(() => {
    setCountdown(formatCountdown());
  }, []);

  useEffect(() => {
    updateCountdown();
    const interval = setInterval(updateCountdown, 60000);
    return () => clearInterval(interval);
  }, [updateCountdown]);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -200 : 200;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const scrollToSelected = () => {
      if (!scrollRef.current) return;

      const container = scrollRef.current;
      const selectedElement = container.querySelector('[data-selected="true"]');

      if (selectedElement) {
        const containerRect = container.getBoundingClientRect();
        const elementRect = (selectedElement as HTMLElement).getBoundingClientRect();

        const isVisible =
          elementRect.left >= containerRect.left && elementRect.right <= containerRect.right;

        if (!isVisible) {
          const offset =
            elementRect.left -
            containerRect.left +
            container.scrollLeft -
            containerRect.width / 2 +
            elementRect.width / 2;
          container.scrollTo({ left: offset, behavior: 'smooth' });
        }
      }
    };

    const timeout = setTimeout(scrollToSelected, 150);
    return () => clearTimeout(timeout);
  }, [viewMode, selectedDate, weeks, days, months]);

  const handleDayClick = (day: DayData) => {
    if (day.isFuture || day.isBeforePost) return;
    setSelectedDate(day.date);
  };

  const handleWeekClick = (week: WeekData) => {
    if (week.isFuture || week.isBeforePost) return;
    setSelectedDate(week.startDate);
  };

  const handleMonthClick = (month: MonthData) => {
    if (month.isFuture || month.isBeforePost) return;
    setSelectedDate(month.date);
  };

  const formatSelectedDate = () => {
    const todayStr = toDateString(today);
    const yesterday = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 1)
    );
    const yesterdayStr = toDateString(yesterday);

    switch (viewMode) {
      case 'daily': {
        const selectedStr = toDateString(selectedDate);
        if (selectedStr === todayStr) return 'Launching Today';
        if (selectedStr === yesterdayStr) return 'Launched Yesterday';
        const month = MONTHS[selectedDate.getUTCMonth()];
        const day = selectedDate.getUTCDate();
        return `Launched on ${month} ${day}`;
      }
      case 'weekly': {
        const currentWeekStart = getWeekStart(today);
        const lastWeekStart = new Date(
          Date.UTC(
            currentWeekStart.getUTCFullYear(),
            currentWeekStart.getUTCMonth(),
            currentWeekStart.getUTCDate() - 7
          )
        );
        const lastWeekEnd = new Date(
          Date.UTC(
            lastWeekStart.getUTCFullYear(),
            lastWeekStart.getUTCMonth(),
            lastWeekStart.getUTCDate() + 6
          )
        );

        const selectedStr = toDateString(selectedDate);
        const currentStartStr = toDateString(currentWeekStart);
        const currentEndStr = toDateString(
          new Date(
            Date.UTC(
              currentWeekStart.getUTCFullYear(),
              currentWeekStart.getUTCMonth(),
              currentWeekStart.getUTCDate() + 6
            )
          )
        );
        const lastStartStr = toDateString(lastWeekStart);
        const lastEndStr = toDateString(lastWeekEnd);

        if (selectedStr >= currentStartStr && selectedStr <= currentEndStr)
          return 'Launching This Week';
        if (selectedStr >= lastStartStr && selectedStr <= lastEndStr) return 'Launched Last Week';
        return `Launched at Week ${getWeekNumber(selectedDate)}`;
      }
      case 'monthly': {
        const currentMonth = today.getUTCMonth();
        const currentYear = today.getUTCFullYear();
        const selectedMonth = selectedDate.getUTCMonth();
        const selectedYear = selectedDate.getUTCFullYear();

        if (selectedMonth === currentMonth && selectedYear === currentYear)
          return 'Launching This Month';
        return `Launched in ${FULL_MONTHS[selectedMonth]} ${selectedYear}`;
      }
      default:
        return 'Launching';
    }
  };

  const viewModeOptions: { value: ViewMode; label: string }[] = useMemo(() => {
    const options: { value: ViewMode; label: string }[] = [
      { value: 'daily', label: 'Daily' },
      { value: 'weekly', label: 'Weekly' },
      { value: 'monthly', label: 'Monthly' },
    ];
    if (launchPeriod === 'weekly') {
      return options.filter((opt) => opt.value !== 'daily');
    }
    return options;
  }, [launchPeriod]);

  const todayStr = toDateString(today);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1 border-b border-border-secondary">
        <div className="flex flex-col sm:flex-row sm:items-start pt-1 sm:justify-between gap-1 border-b border-border-secondary px-5 max-sm:px-3">
          <div className="flex items-center justify-start gap-2">
            <span className="text-base font-bold text-text-primary">{formatSelectedDate()}</span>
            <div className="text-sm text-text-secondary text-left sm:text-right">
              Voting {countdown === 'Ended' ? 'ended' : `ends in ${countdown}`}
            </div>
          </div>
          <div className="flex items-center gap-3 w-fit text-xs sm:text-sm">
            {viewModeOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setViewMode(option.value)}
                className={`py-1 cursor-pointer transition-all duration-200 whitespace-nowrap flex-shrink-0 relative ${
                  viewMode === option.value
                    ? 'text-text-primary font-medium'
                    : 'text-text-secondary'
                }`}
              >
                {option.label}
                {viewMode === option.value && (
                  <div className="absolute -bottom-0.5 left-1/2 transform -translate-x-1/2 w-10 h-[3px] bg-text-primary rounded-full" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-0.5 px-3 h-[32px]">
          <button
            onClick={() => scroll('left')}
            className="p-1.5 max-sm:p-0 rounded-full -mt-1.5 hover:bg-bg-hover cursor-pointer transition-colors flex-shrink-0"
            aria-label="Scroll left"
          >
            <FaChevronLeft className="w-3 h-3 text-text-primary/20" />
          </button>

          <div
            ref={scrollRef}
            className="flex gap-2 overflow-x-auto scrollbar-hide scroll-smooth flex-1 snap-x snap-mandatory"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {viewMode === 'daily' &&
              (() => {
                const monthGroups: { month: string; days: typeof days; isBeforePost: boolean }[] =
                  [];
                let currentMonth = '';
                days.forEach((day) => {
                  if (day.month !== currentMonth) {
                    currentMonth = day.month;
                    monthGroups.push({
                      month: day.month,
                      days: [],
                      isBeforePost: day.isBeforePost,
                    });
                  }
                  monthGroups[monthGroups.length - 1]!.days.push(day);
                });

                return (
                  <div className="flex items-center flex-shrink-0">
                    {monthGroups.map((group) => (
                      <div key={group.month} className="flex items-center">
                        <div
                          className={`sticky left-0 z-10 -mt-2 bg-bg-primary flex items-center pl-1 pr-2 py-1 font-bold text-sm ${group.days.some((day) => day.isToday) ? 'text-text-primary' : 'text-text-muted'}`}
                        >
                          {group.month}
                        </div>
                        <div className="flex items-center gap-1">
                          {group.days.map((day, index) => {
                            const isDisabled = day.isFuture || day.isBeforePost;
                            const isSelected = isSameDay(day.date, selectedDate) && !isDisabled;
                            const isCurrent = day.isToday && !isDisabled;
                            const isPast = toDateString(day.date) < todayStr;
                            return (
                              <div
                                key={`${day.month}-${day.day}-${index}`}
                                className="flex flex-col items-center justify-start snap-center"
                              >
                                <button
                                  data-selected={isSelected}
                                  disabled={isDisabled}
                                  onClick={() => handleDayClick(day)}
                                  className={`flex flex-col items-center justify-center w-6 h-6 rounded-lg transition-all duration-200 ${
                                    isDisabled
                                      ? 'opacity-50 cursor-not-allowed text-text-muted'
                                      : isCurrent
                                        ? 'bg-accent/30 text-accent font-medium hover:bg-accent/40 cursor-pointer'
                                        : isPast
                                          ? 'text-text-tertiary opacity-70 hover:bg-bg-hover cursor-pointer'
                                          : 'text-text-primary hover:bg-bg-hover cursor-pointer'
                                  } ${isSelected && !isCurrent ? 'font-bold' : ''}`}
                                >
                                  <span
                                    className={`text-sm ${isDisabled ? 'text-text-muted' : isCurrent ? 'text-accent font-medium' : isSelected ? 'text-text-primary font-bold' : 'text-text-primary'}`}
                                  >
                                    {day.day}
                                  </span>
                                </button>
                                <span
                                  className={`w-6 h-[3px] ${isSelected ? 'bg-text-primary' : 'bg-transparent'} rounded-full mt-1`}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}

            {viewMode === 'weekly' &&
              weeks.map((week) => {
                const isDisabled = week.isFuture || week.isBeforePost;
                const isSelected = isSameWeek(selectedDate, week.startDate) && !isDisabled;
                const isCurrent = week.isCurrentWeek && !isDisabled;
                const weekEndStr = toDateString(week.endDate);
                const isPast = weekEndStr < todayStr;
                return (
                  <div
                    key={week.weekNumber}
                    className={`flex flex-col items-center justify-start snap-center ${isDisabled ? 'opacity-50' : ''}`}
                  >
                    <button
                      data-selected={isSelected}
                      disabled={isDisabled}
                      onClick={() => handleWeekClick(week)}
                      className={`flex flex-col items-center px-1 py-0.5 rounded-lg transition-all duration-200 flex-shrink-0 min-w-[100px] whitespace-nowrap ${
                        isDisabled
                          ? 'bg-transparent cursor-not-allowed text-text-muted'
                          : isCurrent
                            ? 'bg-accent/30 text-accent font-medium hover:bg-accent/40 cursor-pointer'
                            : isPast
                              ? 'text-text-tertiary opacity-70 hover:bg-bg-hover cursor-pointer'
                              : 'text-text-primary hover:bg-bg-hover cursor-pointer'
                      } ${isSelected && !isCurrent ? 'font-bold' : ''}`}
                    >
                      <span
                        className={`text-sm ${isDisabled ? 'text-text-muted' : isCurrent ? 'text-accent font-medium' : isSelected ? 'text-text-primary font-bold' : 'text-text-primary'}`}
                      >
                        {week.label}
                      </span>
                    </button>
                    {isSelected && (
                      <span
                        className={`w-10 h-[3px] ${isSelected ? 'bg-text-primary' : 'bg-transparent'} rounded-full mt-1`}
                      />
                    )}
                  </div>
                );
              })}

            {viewMode === 'monthly' &&
              months.map((month) => {
                const isDisabled = month.isFuture || month.isBeforePost;
                const isSelected = isSameMonth(month.date, selectedDate) && !isDisabled;
                const isCurrent = month.isCurrentMonth && !isDisabled;
                const monthStartStr = toDateString(month.date);
                const isPast = monthStartStr < todayStr;
                return (
                  <div
                    key={`${month.year}-${month.month}`}
                    className={`flex flex-col items-center justify-start snap-center ${isDisabled ? 'opacity-50' : ''}`}
                  >
                    <button
                      data-selected={isSelected}
                      disabled={isDisabled}
                      onClick={() => handleMonthClick(month)}
                      className={`flex flex-col items-center px-1 py-0.5 rounded-lg transition-all duration-200 flex-shrink-0 min-w-[100px] whitespace-nowrap ${
                        isDisabled
                          ? 'cursor-not-allowed text-text-muted'
                          : isCurrent
                            ? 'bg-accent/30 text-accent font-medium hover:bg-accent/40 cursor-pointer'
                            : isPast
                              ? 'text-text-tertiary opacity-70 hover:bg-bg-hover cursor-pointer'
                              : 'text-text-primary hover:bg-bg-hover cursor-pointer'
                      } ${isSelected && !isCurrent ? 'font-bold' : ''}`}
                    >
                      <span
                        className={`text-sm ${isDisabled ? 'text-text-muted' : isCurrent ? 'text-accent font-medium' : isSelected ? 'font-bold' : ''}`}
                      >
                        {month.month} {month.year}
                      </span>
                    </button>
                    {isSelected && (
                      <span className="w-12 h-[3px] bg-text-primary rounded-full mt-1" />
                    )}
                  </div>
                );
              })}
          </div>

          <button
            onClick={() => scroll('right')}
            className="p-1.5 max-sm:p-0 rounded-full -mt-1.5 hover:bg-bg-hover cursor-pointer transition-colors flex-shrink-0"
            aria-label="Scroll right"
          >
            <FaChevronRight className="w-3 h-3 text-text-primary/20" />
          </button>
        </div>
      </div>
    </div>
  );
};

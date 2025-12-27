import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa6';
import { useDatePicker } from '../context/DatePickerContext';
import { useLaunchPeriod, usePostCreatedAt } from '../context/AppContext';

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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const getWeekNumber = (date: Date): number => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
};

const getStartOfWeek = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
};

const formatDateRange = (start: Date, end: Date): string => {
  const startMonth = MONTHS[start.getMonth()];
  const endMonth = MONTHS[end.getMonth()];

  if (startMonth === endMonth) {
    return `${startMonth} ${start.getDate()}-${end.getDate()}`;
  }
  return `${startMonth} ${start.getDate()}-${endMonth} ${end.getDate()}`;
};

const FUTURE_WEEKS = 10;

const generateWeeks = (today: Date, postCreatedAt: Date): WeekData[] => {
  const weeks: WeekData[] = [];
  const startOfCurrentWeek = getStartOfWeek(today);
  const startOfPostWeek = getStartOfWeek(postCreatedAt);
  startOfPostWeek.setHours(0, 0, 0, 0);

  // Determine how many weeks to show before today, starting from post creation week
  const msInWeek = 7 * 24 * 60 * 60 * 1000;
  const weeksSincePost = Math.ceil((today.getTime() - startOfPostWeek.getTime()) / msInWeek);
  const pastWeeksToShow = Math.max(weeksSincePost, 4); // Show at least 4 weeks or since post

  for (let i = -pastWeeksToShow; i <= FUTURE_WEEKS; i++) {
    const weekStart = new Date(startOfCurrentWeek);
    weekStart.setDate(weekStart.getDate() + i * 7);
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    const isCurrentWeek = i === 0;
    const isFuture = i > 0;
    const isBeforePost = weekStart < startOfPostWeek;

    weeks.push({
      weekNumber: getWeekNumber(weekStart),
      startDate: weekStart,
      endDate: weekEnd,
      label: `Week ${getWeekNumber(weekStart)}`,
      dateRange: formatDateRange(weekStart, weekEnd),
      isFuture,
      isCurrentWeek,
      isBeforePost,
    });
  }

  return weeks;
};

const FUTURE_DAYS = 10;

const generateDays = (today: Date, postCreatedAt: Date): DayData[] => {
  const days: DayData[] = [];
  const todayNormalized = new Date(today);
  todayNormalized.setHours(0, 0, 0, 0);

  const postDateNormalized = new Date(postCreatedAt);
  postDateNormalized.setHours(0, 0, 0, 0);

  // Calculate days since post creation to determine start
  const msInDay = 24 * 60 * 60 * 1000;
  const daysSincePost = Math.ceil(
    (todayNormalized.getTime() - postDateNormalized.getTime()) / msInDay
  );
  const pastDaysToShow = Math.max(daysSincePost, 30); // Show at least 30 days or since post

  for (let i = -pastDaysToShow; i <= FUTURE_DAYS; i++) {
    const date = new Date(todayNormalized);
    date.setDate(date.getDate() + i);

    const isToday = i === 0;
    const isFuture = i > 0;
    const isBeforePost = date < postDateNormalized;

    days.push({
      date,
      day: date.getDate(),
      month: MONTHS[date.getMonth()]!,
      isToday,
      isFuture,
      isBeforePost,
    });
  }

  return days;
};

const PAST_MONTHS = 18;
const FUTURE_MONTHS = 6;

const generateMonths = (today: Date, postCreatedAt: Date): MonthData[] => {
  const months: MonthData[] = [];
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const postDateNormalized = new Date(postCreatedAt);
  postDateNormalized.setDate(1);
  postDateNormalized.setHours(0, 0, 0, 0);

  for (let i = -PAST_MONTHS; i <= FUTURE_MONTHS; i++) {
    const date = new Date(currentYear, currentMonth + i, 1);

    const isFuture =
      date > today && (date.getMonth() !== currentMonth || date.getFullYear() !== currentYear);
    const isCurrentMonth = i === 0;
    const isBeforePost = date < postDateNormalized;

    months.push({
      date,
      month: MONTHS[date.getMonth()]!,
      year: date.getFullYear(),
      isFuture,
      isCurrentMonth,
      isBeforePost,
    });
  }

  return months;
};

const isSameDay = (date1: Date, date2: Date): boolean => {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

const isSameWeek = (week: WeekData, date: Date): boolean => {
  return date >= week.startDate && date <= week.endDate;
};

const isSameMonth = (date1: Date, date2: Date): boolean => {
  return date1.getFullYear() === date2.getFullYear() && date1.getMonth() === date2.getMonth();
};

const formatCountdown = (endDate: Date): string => {
  const now = new Date();
  const diff = endDate.getTime() - now.getTime();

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

  const [weeks, setWeeks] = useState(() => generateWeeks(new Date(), postDate));
  const [days, setDays] = useState(() => generateDays(new Date(), postDate));
  const [months, setMonths] = useState(() => generateMonths(new Date(), postDate));
  const [countdown, setCountdown] = useState('');

  // Update dates when postCreatedAt changes
  useEffect(() => {
    setWeeks(generateWeeks(new Date(), postDate));
    setDays(generateDays(new Date(), postDate));
    setMonths(generateMonths(new Date(), postDate));
  }, [postDate]);

  // Calculate voting end based on launchPeriod setting (not viewMode)
  // Voting ends at 12:01 AM PST (8:01 AM UTC) the next day/week
  const votingEndDate = useMemo(() => {
    const now = new Date();
    if (launchPeriod === 'daily') {
      // Voting ends at 12:01 AM PST tomorrow
      // PST is UTC-8, so 12:01 AM PST = 8:01 AM UTC
      const tomorrow = new Date(now);
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      return new Date(
        Date.UTC(
          tomorrow.getUTCFullYear(),
          tomorrow.getUTCMonth(),
          tomorrow.getUTCDate(),
          8, // 8 AM UTC = 12 AM PST
          1, // 1 minute (12:01 AM)
          0
        )
      );
    } else {
      // Weekly: Voting ends at 12:01 AM PST on Monday of next week
      const startOfThisWeek = getStartOfWeek(now);
      const nextMonday = new Date(startOfThisWeek);
      nextMonday.setDate(nextMonday.getDate() + 7);
      return new Date(
        Date.UTC(
          nextMonday.getFullYear(),
          nextMonday.getMonth(),
          nextMonday.getDate(),
          8, // 8 AM UTC = 12 AM PST
          1, // 1 minute (12:01 AM)
          0
        )
      );
    }
  }, [launchPeriod]);

  const updateCountdown = useCallback(() => {
    setCountdown(formatCountdown(votingEndDate));
  }, [votingEndDate]);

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
      if (scrollRef.current) {
        const container = scrollRef.current;
        const selectedElement = container.querySelector('[data-selected="true"]');
        if (selectedElement) {
          selectedElement.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
            inline: 'center',
          });
        }
      }
    };

    // Use a small timeout to ensure DOM is ready
    const timeout = setTimeout(scrollToSelected, 100);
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

  const FULL_MONTHS = [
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

  const formatSelectedDate = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    switch (viewMode) {
      case 'daily': {
        const selectedDateNormalized = new Date(selectedDate);
        selectedDateNormalized.setHours(0, 0, 0, 0);

        if (isSameDay(selectedDateNormalized, today)) {
          return 'Launching Today';
        } else if (isSameDay(selectedDateNormalized, yesterday)) {
          return 'Launched Yesterday';
        } else {
          const month = MONTHS[selectedDate.getMonth()];
          const day = selectedDate.getDate();
          return `Launched on ${month} ${day}`;
        }
      }
      case 'weekly': {
        const thisWeekStart = getStartOfWeek(today);
        const thisWeekEnd = new Date(thisWeekStart);
        thisWeekEnd.setDate(thisWeekEnd.getDate() + 6);

        const lastWeekStart = new Date(thisWeekStart);
        lastWeekStart.setDate(lastWeekStart.getDate() - 7);
        const lastWeekEnd = new Date(lastWeekStart);
        lastWeekEnd.setDate(lastWeekEnd.getDate() + 6);

        if (selectedDate >= thisWeekStart && selectedDate <= thisWeekEnd) {
          return 'Launching This Week';
        } else if (selectedDate >= lastWeekStart && selectedDate <= lastWeekEnd) {
          return 'Launched Last Week';
        } else {
          return `Launched at Week ${getWeekNumber(selectedDate)}`;
        }
      }
      case 'monthly': {
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();
        const selectedMonth = selectedDate.getMonth();
        const selectedYear = selectedDate.getFullYear();

        if (selectedMonth === currentMonth && selectedYear === currentYear) {
          return 'Launching This Month';
        } else {
          return `Launched in ${FULL_MONTHS[selectedMonth]} ${selectedYear}`;
        }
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
    // If weekly mode, filter out daily option
    if (launchPeriod === 'weekly') {
      return options.filter((opt) => opt.value !== 'daily');
    }
    return options;
  }, [launchPeriod]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1 border-b border-border-secondary">
        {/* View Mode Selector */}
        <div className="flex flex-col sm:flex-row sm:items-start pt-1 sm:justify-between gap-1 border-b border-border-secondary px-5 max-sm:px-3">
          <div className="flex items-center justify-start gap-2">
            <span className="text-base font-bold text-text-primary">{formatSelectedDate()}</span>

            <div className="text-xs text-text-secondary text-left sm:text-right">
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

        {/* Date Picker */}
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
                        {/* Sticky month label */}
                        <div
                          className={`sticky left-0 z-10 -mt-2 bg-bg-primary flex items-center pl-1 pr-2 py-1 font-bold text-sm ${group.days.some((day) => day.isToday) ? 'text-text-primary' : 'text-text-muted'}`}
                        >
                          {group.month}
                        </div>
                        {/* Days in this month */}
                        <div className="flex items-center gap-1">
                          {group.days.map((day, index) => {
                            const isDisabled = day.isFuture || day.isBeforePost;
                            const isSelected = isSameDay(day.date, selectedDate) && !isDisabled;
                            const isCurrent = day.isToday && !isDisabled;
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
                                        : day.date < new Date(new Date().setHours(0, 0, 0, 0))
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
                const isSelected = isSameWeek(week, selectedDate) && !isDisabled;
                const isCurrent = week.isCurrentWeek && !isDisabled;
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
                            : week.endDate < new Date()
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
                            : month.date <
                                new Date(new Date().getFullYear(), new Date().getMonth(), 1)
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

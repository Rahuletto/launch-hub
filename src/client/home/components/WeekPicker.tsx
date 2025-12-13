import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa6';
import { useDatePicker } from '../context/DatePickerContext';
import { useLaunchPeriod } from '../context/AppContext';

type ViewMode = 'daily' | 'weekly' | 'monthly' | 'yearly';

type WeekData = {
  weekNumber: number;
  startDate: Date;
  endDate: Date;
  label: string;
  dateRange: string;
  isFuture: boolean;
  isCurrentWeek: boolean;
};

type DayData = {
  date: Date;
  day: number;
  month: string;
  isToday: boolean;
  isFuture: boolean;
};

type MonthData = {
  date: Date;
  month: string;
  year: number;
  isFuture: boolean;
  isCurrentMonth: boolean;
};

type YearData = {
  year: number;
  isFuture: boolean;
  isCurrentYear: boolean;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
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

const PAST_WEEKS = 6;
const FUTURE_WEEKS = 2;

const generateWeeks = (today: Date): WeekData[] => {
  const weeks: WeekData[] = [];
  const startOfCurrentWeek = getStartOfWeek(today);

  for (let i = -PAST_WEEKS; i <= FUTURE_WEEKS; i++) {
    const weekStart = new Date(startOfCurrentWeek);
    weekStart.setDate(weekStart.getDate() + i * 7);
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    const isCurrentWeek = i === 0;
    const isFuture = i > 0;

    weeks.push({
      weekNumber: getWeekNumber(weekStart),
      startDate: weekStart,
      endDate: weekEnd,
      label: `Week ${getWeekNumber(weekStart)}`,
      dateRange: formatDateRange(weekStart, weekEnd),
      isFuture,
      isCurrentWeek,
    });
  }

  return weeks;
};

const PAST_DAYS = 14;
const FUTURE_DAYS = 6;

const generateDays = (today: Date): DayData[] => {
  const days: DayData[] = [];
  const todayNormalized = new Date(today);
  todayNormalized.setHours(0, 0, 0, 0);

  for (let i = -PAST_DAYS; i <= FUTURE_DAYS; i++) {
    const date = new Date(todayNormalized);
    date.setDate(date.getDate() + i);

    const isToday = i === 0;
    const isFuture = i > 0;

    days.push({
      date,
      day: date.getDate(),
      month: MONTHS[date.getMonth()]!,
      isToday,
      isFuture,
    });
  }

  return days;
};

const PAST_MONTHS = 12;
const FUTURE_MONTHS = 1;

const generateMonths = (today: Date): MonthData[] => {
  const months: MonthData[] = [];
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  for (let i = -PAST_MONTHS; i <= FUTURE_MONTHS; i++) {
    const date = new Date(currentYear, currentMonth + i, 1);
    const isFuture = i > 0;
    const isCurrentMonth = i === 0;

    months.push({
      date,
      month: MONTHS[date.getMonth()]!,
      year: date.getFullYear(),
      isFuture,
      isCurrentMonth,
    });
  }

  return months;
};

const PAST_YEARS = 5;
const FUTURE_YEARS = 0;

const generateYears = (today: Date): YearData[] => {
  const years: YearData[] = [];
  const currentYear = today.getFullYear();

  for (let i = -PAST_YEARS; i <= FUTURE_YEARS; i++) {
    const year = currentYear + i;
    const isFuture = i > 0;
    const isCurrentYear = i === 0;

    years.push({
      year,
      isFuture,
      isCurrentYear,
    });
  }

  return years;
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
  const { viewMode, setViewMode, selectedDate, setSelectedDate, dateRange } = useDatePicker();
  const launchPeriod = useLaunchPeriod();
  const scrollRef = useRef<HTMLDivElement>(null);

  const [weeks] = useState(() => generateWeeks(new Date()));
  const [days] = useState(() => generateDays(new Date()));
  const [months] = useState(() => generateMonths(new Date()));
  const [years] = useState(() => generateYears(new Date()));
  const [countdown, setCountdown] = useState('');

  // Calculate voting end based on launchPeriod setting (not viewMode)
  const votingEndDate = useMemo(() => {
    const now = new Date();
    if (launchPeriod === 'daily') {
      // End of current day
      const endOfDay = new Date(now);
      endOfDay.setHours(23, 59, 59, 999);
      return endOfDay;
    } else {
      // End of current week (weekly)
      const endOfWeek = getStartOfWeek(now);
      endOfWeek.setDate(endOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);
      return endOfWeek;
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
    if (scrollRef.current) {
      const container = scrollRef.current;
      const selectedElement = container.querySelector('[data-selected="true"]');
      if (selectedElement) {
        selectedElement.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [viewMode]);

  const handleDayClick = (day: DayData) => {
    if (day.isFuture) return;
    setSelectedDate(day.date);
  };

  const handleWeekClick = (week: WeekData) => {
    if (week.isFuture) return;
    setSelectedDate(week.startDate);
  };

  const handleMonthClick = (month: MonthData) => {
    if (month.isFuture) return;
    setSelectedDate(month.date);
  };

  const handleYearClick = (year: YearData) => {
    if (year.isFuture) return;
    const date = new Date(year.year, 0, 1);
    setSelectedDate(date);
  };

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
          return 'Top Products Today';
        } else if (isSameDay(selectedDateNormalized, yesterday)) {
          return 'Top Products Yesterday';
        } else {
          const month = MONTHS[selectedDate.getMonth()];
          const day = selectedDate.getDate();
          return `Top Products on ${month} ${day}`;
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
          return 'Top Products This Week';
        } else if (selectedDate >= lastWeekStart && selectedDate <= lastWeekEnd) {
          return 'Top Products Last Week';
        } else {
          return `Top Products Week ${getWeekNumber(selectedDate)}`;
        }
      }
      case 'monthly': {
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();
        const selectedMonth = selectedDate.getMonth();
        const selectedYear = selectedDate.getFullYear();

        if (selectedMonth === currentMonth && selectedYear === currentYear) {
          return 'Top Products This Month';
        } else if (
          (selectedMonth === currentMonth - 1 && selectedYear === currentYear) ||
          (selectedMonth === 11 && currentMonth === 0 && selectedYear === currentYear - 1)
        ) {
          return 'Top Products Last Month';
        } else {
          return `Top Products in ${FULL_MONTHS[selectedMonth]} ${selectedYear}`;
        }
      }
      case 'yearly': {
        const currentYear = today.getFullYear();
        const selectedYear = selectedDate.getFullYear();

        if (selectedYear === currentYear) {
          return 'Top Products This Year';
        } else if (selectedYear === currentYear - 1) {
          return 'Top Products Last Year';
        } else {
          return `Top Products in ${selectedYear}`;
        }
      }
      default:
        return 'Top Products';
    }
  };


  const viewModeOptions: { value: ViewMode; label: string }[] = useMemo(() => {
    const options: { value: ViewMode; label: string }[] = [
      { value: 'daily', label: 'Daily' },
      { value: 'weekly', label: 'Weekly' },
      { value: 'monthly', label: 'Monthly' },
      { value: 'yearly', label: 'Yearly' },
    ];
    // If weekly mode, filter out daily option
    if (launchPeriod === 'weekly') {
      return options.filter((opt) => opt.value !== 'daily');
    }
    return options;
  }, [launchPeriod]);

  return (
    <div className="flex flex-col gap-2 sm:gap-3">
      <div className="flex flex-col gap-2 sm:gap-3 px-2 sm:px-3 py-2 border-b border-border-secondary">
        {/* View Mode Selector */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div className="flex items-center gap-0.5 sm:gap-1 p-0.5 bg-bg-tertiary w-fit rounded-lg text-xs sm:text-sm overflow-x-auto scrollbar-hide">
            {viewModeOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setViewMode(option.value)}
                className={`px-2 sm:px-3 py-1 rounded-lg cursor-pointer transition-all duration-200 whitespace-nowrap flex-shrink-0 ${
                  viewMode === option.value
                    ? 'bg-accent text-white font-medium'
                    : 'text-text-secondary hover:bg-bg-hover'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="text-xs text-text-tertiary text-left sm:text-right">
            Voting{' '}
            <span className="font-medium text-text-primary">
              {countdown === 'Ended' ? 'ended' : `ends in ${countdown}`}
            </span>
          </div>
        </div>

        {/* Date Picker */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => scroll('left')}
            className="p-2 rounded-full hover:bg-bg-hover cursor-pointer transition-colors flex-shrink-0"
            aria-label="Scroll left"
          >
            <FaChevronLeft className="w-3 h-3 text-text-tertiary" />
          </button>

          <div
            ref={scrollRef}
            className="flex gap-2 overflow-x-auto scrollbar-hide scroll-smooth flex-1"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {viewMode === 'daily' && (
              <div className="flex items-center gap-1 flex-shrink-0">
                {days.map((day, index) => {
                  const isSelected = isSameDay(day.date, selectedDate) && !day.isFuture;
                  const isFirstOfMonth = day.day === 1 || index === 0;
                  return (
                    <div
                      key={`${day.month}-${day.day}-${index}`}
                      className="flex items-center gap-1"
                    >
                      {isFirstOfMonth && (
                        <div className="sticky left-0 z-10 flex items-center px-2 py-1 rounded-md bg-bg-tertiary text-text-primary font-medium text-sm">
                          {day.month}
                        </div>
                      )}
                      <button
                        data-selected={isSelected}
                        disabled={day.isFuture}
                        onClick={() => handleDayClick(day)}
                        className={`flex flex-col items-center justify-center w-10 h-10 rounded-lg transition-all duration-200 ${
                          day.isFuture
                            ? 'opacity-60 cursor-not-allowed text-text-muted'
                            : isSelected
                              ? 'bg-accent text-white cursor-pointer'
                              : day.isToday
                                ? 'bg-accent/20 text-accent font-medium hover:bg-accent/30 cursor-pointer'
                                : 'text-text-primary hover:bg-bg-hover cursor-pointer'
                        }`}
                      >
                        <span className="text-sm font-medium">{day.day}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {viewMode === 'weekly' &&
              weeks.map((week) => {
                const isSelected = isSameWeek(week, selectedDate) && !week.isFuture;
                return (
                  <div
                    key={week.weekNumber}
                    className={`flex flex-col items-center gap-1 ${week.isFuture ? 'opacity-50' : ''}`}
                  >
                    <button
                      data-selected={isSelected}
                      disabled={week.isFuture}
                      onClick={() => handleWeekClick(week)}
                      className={`flex flex-col items-center px-3 py-1 rounded-lg transition-all duration-200 flex-shrink-0 min-w-[100px] ${
                        week.isFuture
                          ? 'bg-transparent border-2 border-transparent cursor-not-allowed'
                          : isSelected
                            ? 'bg-accent border-2 border-accent text-white cursor-pointer'
                            : week.isCurrentWeek
                              ? 'bg-accent/20 text-accent font-medium hover:bg-accent/30 border border-transparent cursor-pointer'
                              : 'bg-transparent border-2 border-transparent hover:bg-bg-hover cursor-pointer'
                      }`}
                    >
                      <span
                        className={`text-sm font-medium ${isSelected ? 'text-text-inverse' : week.isCurrentWeek ? 'text-accent' : 'text-text-primary'}`}
                      >
                        {week.label}
                      </span>
                    </button>
                    <span
                      className={`text-xs ${isSelected ? 'text-accent/70' : 'text-text-tertiary'}`}
                    >
                      {week.dateRange}
                    </span>
                  </div>
                );
              })}

            {viewMode === 'monthly' &&
              months.map((month) => {
                const isSelected = isSameMonth(month.date, selectedDate) && !month.isFuture;
                return (
                  <button
                    key={`${month.year}-${month.month}`}
                    data-selected={isSelected}
                    disabled={month.isFuture}
                    onClick={() => handleMonthClick(month)}
                    className={`flex flex-col items-center px-4 py-2 rounded-lg transition-all duration-200 flex-shrink-0 min-w-[80px] ${
                      month.isFuture
                        ? 'opacity-50 cursor-not-allowed'
                        : isSelected
                          ? 'bg-accent text-white cursor-pointer'
                          : month.isCurrentMonth
                            ? 'bg-accent/20 text-accent font-medium hover:bg-accent/30 cursor-pointer'
                            : 'text-text-primary hover:bg-bg-hover cursor-pointer'
                    }`}
                  >
                    <span className="text-sm font-medium">{month.month}</span>
                    <span
                      className={`text-xs ${isSelected ? 'text-text-inverse/70' : 'text-text-tertiary'}`}
                    >
                      {month.year}
                    </span>
                  </button>
                );
              })}

            {viewMode === 'yearly' &&
              years.map((year) => {
                const isSelected = selectedDate.getFullYear() === year.year && !year.isFuture;
                return (
                  <button
                    key={year.year}
                    data-selected={isSelected}
                    disabled={year.isFuture}
                    onClick={() => handleYearClick(year)}
                    className={`flex items-center justify-center px-6 py-2 rounded-lg transition-all duration-200 flex-shrink-0 min-w-[80px] ${
                      year.isFuture
                        ? 'opacity-50 cursor-not-allowed'
                        : isSelected
                          ? 'bg-accent text-white cursor-pointer'
                          : year.isCurrentYear
                            ? 'bg-accent/20 text-accent font-medium hover:bg-accent/30 cursor-pointer'
                            : 'text-text-primary hover:bg-bg-hover cursor-pointer'
                    }`}
                  >
                    <span className="text-sm font-medium">{year.year}</span>
                  </button>
                );
              })}
          </div>

          <button
            onClick={() => scroll('right')}
            className="p-2 rounded-full hover:bg-bg-hover cursor-pointer transition-colors flex-shrink-0"
            aria-label="Scroll right"
          >
            <FaChevronRight className="w-3 h-3 text-text-tertiary" />
          </button>
        </div>
      </div>
      <div className="flex items-center px-3 sm:px-5 justify-between">
        <div className="text-lg sm:text-2xl font-bold text-text-secondary">
          {formatSelectedDate()}
        </div>
      </div>
    </div>
  );
};

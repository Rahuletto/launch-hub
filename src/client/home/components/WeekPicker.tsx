import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa6';
import { HiCalendar, HiX } from 'react-icons/hi';
import { useDatePicker, useDateRange } from '../context/DatePickerContext';
import { useLaunchPeriod } from '../context/AppContext';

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
  const { dateRange } = useDateRange();
  const launchPeriod = useLaunchPeriod();
  const scrollRef = useRef<HTMLDivElement>(null);

  const [weeks] = useState(() => generateWeeks(new Date()));
  const [days] = useState(() => generateDays(new Date()));
  const [countdown, setCountdown] = useState('');
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const votingEndDate = useMemo(() => dateRange.end, [dateRange.end]);

  const showDaily = launchPeriod === 'daily' || launchPeriod === 'daily_weekly';
  const showWeekly = launchPeriod === 'weekly' || launchPeriod === 'daily_weekly';
  const showToggle = showDaily && showWeekly;

  useEffect(() => {
    if (launchPeriod === 'daily' && viewMode === 'weekly') {
      setViewMode('daily');
    } else if (launchPeriod === 'weekly' && viewMode === 'daily') {
      setViewMode('weekly');
    }
  }, [launchPeriod, viewMode, setViewMode]);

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
  }, [viewMode, isPickerOpen]);

  const handleDayClick = (day: DayData) => {
    if (day.isFuture) return;
    setSelectedDate(day.date);
  };

  const handleWeekClick = (week: WeekData) => {
    if (week.isFuture) return;
    setSelectedDate(week.startDate);
  };

  const formatSelectedDate = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const thisWeekStart = getStartOfWeek(today);
    const thisWeekEnd = new Date(thisWeekStart);
    thisWeekEnd.setDate(thisWeekEnd.getDate() + 6);
    thisWeekEnd.setHours(23, 59, 59, 999);

    const lastWeekStart = new Date(thisWeekStart);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);
    const lastWeekEnd = new Date(lastWeekStart);
    lastWeekEnd.setDate(lastWeekEnd.getDate() + 6);
    lastWeekEnd.setHours(23, 59, 59, 999);

    if (viewMode === 'daily') {
      const selectedDateNormalized = new Date(selectedDate);
      selectedDateNormalized.setHours(0, 0, 0, 0);

      if (isSameDay(selectedDateNormalized, today)) {
        return 'Top Products launching Today';
      } else if (isSameDay(selectedDateNormalized, yesterday)) {
        return 'Top Products launching Yesterday';
      } else {
        const month = MONTHS[selectedDate.getMonth()];
        const day = selectedDate.getDate();
        const isPast = selectedDateNormalized < today;
        return `Top Products ${isPast ? 'launched' : 'launching'} at ${month} ${day}`;
      }
    } else {
      const selectedWeekStart = getStartOfWeek(selectedDate);
      const selectedWeekEnd = new Date(selectedWeekStart);
      selectedWeekEnd.setDate(selectedWeekEnd.getDate() + 6);
      selectedWeekEnd.setHours(23, 59, 59, 999);

      if (selectedDate >= thisWeekStart && selectedDate <= thisWeekEnd) {
        return 'Top Products launching this week';
      } else if (selectedDate >= lastWeekStart && selectedDate <= lastWeekEnd) {
        return 'Top Products launched last week';
      } else {
        const isPast = selectedWeekEnd < today;
        return `Top Products ${isPast ? 'launched' : 'launching'}`;
      }
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 px-3 py-2 border-b border-gray-200/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {showToggle ? (
              <div className="flex items-center gap-1 p-0.5 bg-gray-100 rounded-lg text-sm">
                <button
                  onClick={() => setViewMode('daily')}
                  className={`px-3 py-1 rounded-lg cursor-pointer transition-all duration-200 ${
                    viewMode === 'daily'
                      ? 'bg-accent text-white font-medium'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  Daily
                </button>
                <button
                  onClick={() => setViewMode('weekly')}
                  className={`px-3 py-1 rounded-lg cursor-pointer transition-all duration-200 ${
                    viewMode === 'weekly'
                      ? 'bg-accent text-white font-medium'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  Weekly
                </button>
              </div>
            ) : (
              <div className="px-3 py-1 bg-accent/10 text-accent rounded-lg text-sm font-medium">
                {showDaily ? 'Daily' : 'Weekly'}
              </div>
            )}
            <button
              onClick={() => {
                setIsPickerOpen((a) => !a);
              }}
              className="p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
              aria-label={isPickerOpen ? 'Close picker' : 'Open picker'}
            >
              {isPickerOpen ? (
                <HiX className="w-4 h-4 text-gray-600" />
              ) : (
                <HiCalendar className="w-4 h-4 text-gray-600" />
              )}
            </button>
          </div>
          <div className="text-xs text-gray-500">
            Voting{' '}
            <span className="font-medium text-gray-700">
              {countdown === 'Ended' ? 'ended' : `ends in ${countdown}`}
            </span>
          </div>
        </div>

        {isPickerOpen && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => scroll('left')}
              className="p-2 rounded-full hover:bg-gray-100 cursor-pointer transition-colors flex-shrink-0"
              aria-label="Scroll left"
            >
              <FaChevronLeft className="w-3 h-3 text-gray-500" />
            </button>

            <div
              ref={scrollRef}
              className="flex gap-2 overflow-x-auto scrollbar-hide scroll-smooth flex-1"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {viewMode === 'weekly' ? (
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
                              ? 'bg-accent border-2 border-accent cursor-pointer'
                              : week.isCurrentWeek
                                ? 'bg-accent/20 text-accent font-medium hover:bg-accent/30 border border-transparent cursor-pointer'
                                : 'bg-transparent border-2 border-transparent hover:bg-gray-100 cursor-pointer'
                        }`}
                      >
                        <span
                          className={`text-sm font-medium ${isSelected ? 'text-white' : week.isCurrentWeek ? 'text-accent' : 'text-gray-700'}`}
                        >
                          {week.label}
                        </span>
                      </button>
                      <span
                        className={`text-xs ${isSelected ? 'text-accent/70' : 'text-gray-500'}`}
                      >
                        {week.dateRange}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="flex items-center gap-1 flex-shrink-0">
                  {days.map((day, index) => {
                    const isSelected = isSameDay(day.date, selectedDate) && !day.isFuture;
                    const isFirstOfMonth = day.day === 1 || index === 0;
                    return (
                      <>
                        {isFirstOfMonth && (
                          <div className="sticky left-0 z-10 flex items-center px-2 py-1 rounded-md bg-gray-100 text-gray-700 font-medium text-sm">
                            {day.month}
                          </div>
                        )}
                        <button
                          data-selected={isSelected}
                          disabled={day.isFuture}
                          onClick={() => handleDayClick(day)}
                          className={`flex flex-col items-center justify-center w-10 h-10 rounded-lg transition-all duration-200 ${
                            day.isFuture
                              ? 'opacity-60 cursor-not-allowed text-gray-400'
                              : isSelected
                                ? 'bg-accent text-white cursor-pointer'
                                : day.isToday
                                  ? 'bg-accent/20 text-accent font-medium hover:bg-accent/30 cursor-pointer'
                                  : 'text-gray-700 hover:bg-gray-100 cursor-pointer'
                          }`}
                        >
                          <span className="text-sm font-medium">{day.day}</span>
                        </button>
                      </>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              onClick={() => scroll('right')}
              className="p-2 rounded-full hover:bg-gray-100 cursor-pointer transition-colors flex-shrink-0"
              aria-label="Scroll right"
            >
              <FaChevronRight className="w-3 h-3 text-gray-500" />
            </button>
          </div>
        )}
      </div>
      {!isPickerOpen && (
        <div className="text-2xl px-3 font-bold text-gray-700">{formatSelectedDate()}</div>
      )}
    </div>
  );
};

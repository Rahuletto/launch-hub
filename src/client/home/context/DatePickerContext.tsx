import { createContext, useContext, useState, ReactNode, useMemo } from 'react';

type ViewMode = 'daily' | 'weekly' | 'monthly' | 'yearly';
type DisplayMode = 'list' | 'grid';

type DateRange = {
  start: Date;
  end: Date;
};

type DatePickerContextValue = {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  displayMode: DisplayMode;
  setDisplayMode: (mode: DisplayMode) => void;
  selectedDate: Date;
  setSelectedDate: (date: Date) => void;
  dateRange: DateRange;
  weekNumber: number;
};

const DatePickerContext = createContext<DatePickerContextValue | null>(null);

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
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getEndOfWeek = (date: Date): Date => {
  const start = getStartOfWeek(date);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end;
};

const getStartOfDay = (date: Date): Date => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getEndOfDay = (date: Date): Date => {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
};

const getStartOfMonth = (date: Date): Date => {
  const d = new Date(date);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getEndOfMonth = (date: Date): Date => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + 1);
  d.setDate(0);
  d.setHours(23, 59, 59, 999);
  return d;
};

const getStartOfYear = (date: Date): Date => {
  const d = new Date(date);
  d.setMonth(0);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getEndOfYear = (date: Date): Date => {
  const d = new Date(date);
  d.setMonth(11);
  d.setDate(31);
  d.setHours(23, 59, 59, 999);
  return d;
};

type DatePickerProviderProps = {
  children: ReactNode;
  initialViewMode?: ViewMode;
};

export const DatePickerProvider = ({
  children,
  initialViewMode = 'weekly',
}: DatePickerProviderProps) => {
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('list');
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  });

  const dateRange = useMemo<DateRange>(() => {
    switch (viewMode) {
      case 'daily':
        return {
          start: getStartOfDay(selectedDate),
          end: getEndOfDay(selectedDate),
        };
      case 'weekly':
        return {
          start: getStartOfWeek(selectedDate),
          end: getEndOfWeek(selectedDate),
        };
      case 'monthly':
        return {
          start: getStartOfMonth(selectedDate),
          end: getEndOfMonth(selectedDate),
        };
      case 'yearly':
        return {
          start: getStartOfYear(selectedDate),
          end: getEndOfYear(selectedDate),
        };
      default:
        return {
          start: getStartOfWeek(selectedDate),
          end: getEndOfWeek(selectedDate),
        };
    }
  }, [viewMode, selectedDate]);

  const weekNumber = useMemo(() => getWeekNumber(selectedDate), [selectedDate]);

  return (
    <DatePickerContext.Provider
      value={{
        viewMode,
        setViewMode,
        displayMode,
        setDisplayMode,
        selectedDate,
        setSelectedDate,
        dateRange,
        weekNumber,
      }}
    >
      {children}
    </DatePickerContext.Provider>
  );
};

export const useDatePicker = () => {
  const context = useContext(DatePickerContext);
  if (!context) throw new Error('useDatePicker must be used within DatePickerProvider');
  return context;
};

export const useViewMode = () => {
  const { viewMode, setViewMode } = useDatePicker();
  return { viewMode, setViewMode };
};

export const useSelectedDate = () => {
  const { selectedDate, setSelectedDate } = useDatePicker();
  return { selectedDate, setSelectedDate };
};

export const useDateRange = () => {
  const { dateRange, viewMode, weekNumber } = useDatePicker();
  return { dateRange, viewMode, weekNumber };
};

export const useDisplayMode = () => {
  const { displayMode, setDisplayMode } = useDatePicker();
  return { displayMode, setDisplayMode };
};

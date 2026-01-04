import { createContext, useContext, useState, ReactNode, useMemo } from 'react';
import { getPSTWeekStart, getMonthStart, getWeekKey, getMonthKey, getDateKey, getWeekNumber } from '../utils/pst';

type ViewMode = 'daily' | 'weekly' | 'monthly';
type DisplayMode = 'list' | 'grid';
type DateRange = { start: Date; end: Date };

type DatePickerContextValue = {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  displayMode: DisplayMode;
  setDisplayMode: (mode: DisplayMode) => void;
  selectedDate: Date;
  setSelectedDate: (date: Date) => void;
  dateRange: DateRange;
  weekNumber: number;
  selectedDateKey: string;
  selectedWeekKey: string;
  selectedMonthKey: string;
};

const DatePickerContext = createContext<DatePickerContextValue | null>(null);

const getStartOfDay = (date: Date): Date => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0));
const getEndOfDay = (date: Date): Date => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999));
const getWeekEnd = (weekStart: Date): Date => {
  const end = new Date(weekStart);
  end.setUTCDate(end.getUTCDate() + 6);
  end.setUTCHours(23, 59, 59, 999);
  return end;
};
const getMonthEnd = (date: Date): Date => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0, 23, 59, 59, 999));

type DatePickerProviderProps = { children: ReactNode; initialViewMode?: ViewMode };

export const DatePickerProvider = ({ children, initialViewMode = 'weekly' }: DatePickerProviderProps) => {
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('list');
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate(), 8, 0, 0, 0)));

  const dateRange = useMemo<DateRange>(() => {
    switch (viewMode) {
      case 'daily':
        return { start: getStartOfDay(selectedDate), end: getEndOfDay(selectedDate) };
      case 'weekly': {
        const weekStart = getPSTWeekStart(selectedDate);
        return { start: weekStart, end: getWeekEnd(weekStart) };
      }
      case 'monthly': {
        const monthStart = getMonthStart(selectedDate);
        return { start: monthStart, end: getMonthEnd(monthStart) };
      }
      default: {
        const weekStart = getPSTWeekStart(selectedDate);
        return { start: weekStart, end: getWeekEnd(weekStart) };
      }
    }
  }, [viewMode, selectedDate]);

  const weekNumber = useMemo(() => getWeekNumber(selectedDate), [selectedDate]);
  const selectedDateKey = useMemo(() => getDateKey(selectedDate), [selectedDate]);
  const selectedWeekKey = useMemo(() => getWeekKey(selectedDate), [selectedDate]);
  const selectedMonthKey = useMemo(() => getMonthKey(selectedDate), [selectedDate]);

  return (
    <DatePickerContext.Provider value={{ viewMode, setViewMode, displayMode, setDisplayMode, selectedDate, setSelectedDate, dateRange, weekNumber, selectedDateKey, selectedWeekKey, selectedMonthKey }}>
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

export const useFilterKeys = () => {
  const { viewMode, selectedDateKey, selectedWeekKey, selectedMonthKey } = useDatePicker();
  return { viewMode, selectedDateKey, selectedWeekKey, selectedMonthKey };
};

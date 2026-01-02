import { createContext, useContext, useState, ReactNode, useMemo } from 'react';
import { getWeekStart, getMonthStart } from '../utils/date';

type ViewMode = 'daily' | 'weekly' | 'monthly';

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

const getStartOfDay = (date: Date): Date => {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0)
  );
};

const getEndOfDay = (date: Date): Date => {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999)
  );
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
          start: getWeekStart(selectedDate),
          end: new Date(
            Date.UTC(
              selectedDate.getUTCFullYear(),
              selectedDate.getUTCMonth(),
              selectedDate.getUTCDate() + 6,
              23,
              59,
              59,
              999
            )
          ),
        };
      case 'monthly':
        return {
          start: getMonthStart(selectedDate),
          end: new Date(
            Date.UTC(
              selectedDate.getUTCFullYear(),
              selectedDate.getUTCMonth() + 1,
              0,
              23,
              59,
              59,
              999
            )
          ),
        };
      default:
        return {
          start: getWeekStart(selectedDate),
          end: new Date(
            Date.UTC(
              selectedDate.getUTCFullYear(),
              selectedDate.getUTCMonth(),
              selectedDate.getUTCDate() + 6,
              23,
              59,
              59,
              999
            )
          ),
        };
    }
  }, [viewMode, selectedDate]);

  const weekNumber = useMemo(() => {
    const d = new Date(selectedDate);
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  }, [selectedDate]);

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

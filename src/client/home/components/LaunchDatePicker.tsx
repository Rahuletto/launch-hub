import { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import { startOfWeek, endOfWeek, getWeek, getYear, eachDayOfInterval, format } from 'date-fns';
import 'react-datepicker/dist/react-datepicker.css';

type LaunchDatePickerProps = {
  value: Date | null;
  onChange: (date: Date | null, weekStart?: Date, weekEnd?: Date) => void;
  isWeekly: boolean;
  minDate?: Date;
  label?: string;
};

export const LaunchDatePicker = ({
  value,
  onChange,
  isWeekly,
  minDate,
  label,
}: LaunchDatePickerProps) => {
  const [launchCounts, setLaunchCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const res = await fetch('/api/launch-counts');
        if (res.ok) {
          const counts = await res.json();
          setLaunchCounts(counts);
        }
      } catch (err) {
        console.error('Failed to fetch launch counts:', err);
      }
    };
    void fetchCounts();
  }, []);

  const handleChange = (date: Date | null) => {
    if (!date) {
      onChange(null);
      return;
    }

    if (isWeekly) {
      const weekStart = startOfWeek(date, { weekStartsOn: 1 }); // Monday start
      const weekEnd = endOfWeek(date, { weekStartsOn: 1 });
      onChange(weekStart, weekStart, weekEnd);
    } else {
      onChange(date);
    }
  };

  const getDisplayText = () => {
    if (!value) return '';
    if (isWeekly) {
      const weekNum = getWeek(value, { weekStartsOn: 1 });
      const year = getYear(value);
      const weekStart = startOfWeek(value, { weekStartsOn: 1 });
      const weekEnd = endOfWeek(value, { weekStartsOn: 1 });
      return `Week ${weekNum}, ${year} (${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`;
    }
    return value.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getCountForDate = (date: Date): number => {
    if (isWeekly) {
      const weekStart = startOfWeek(date, { weekStartsOn: 1 });
      const weekEnd = endOfWeek(date, { weekStartsOn: 1 });
      const days = eachDayOfInterval({ start: weekStart, end: weekEnd });
      return days.reduce((sum, d) => {
        const key = format(d, 'yyyy-MM-dd');
        return sum + (launchCounts[key] || 0);
      }, 0);
    }
    const key = format(date, 'yyyy-MM-dd');
    return launchCounts[key] || 0;
  };

  const selectedCount = value ? getCountForDate(value) : 0;

  const renderDayContents = (day: number, date: Date | undefined) => {
    if (!date) return <span>{day}</span>;
    const key = format(date, 'yyyy-MM-dd');
    const count = launchCounts[key] || 0;
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        <span>{day}</span>
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-accent text-white text-[8px] font-bold rounded-full w-3 h-3 flex items-center justify-center">
            {count}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-2">
      {label && <label className="block text-sm font-semibold">{label}</label>}
      <div className="launch-datepicker-wrapper">
        {/* @ts-expect-error - react-datepicker types have strict requirements that don't match our usage */}
        <DatePicker
          selected={value}
          onChange={handleChange}
          showWeekPicker={isWeekly}
          showWeekNumbers={isWeekly}
          calendarStartDay={1}
          minDate={minDate}
          dateFormat={isWeekly ? "'Week' w, yyyy" : 'MMMM d, yyyy'}
          placeholderText={isWeekly ? 'Select a week' : 'Select a date'}
          className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer bg-bg-primary text-text-primary"
          calendarClassName="launch-datepicker-calendar"
          wrapperClassName="w-full"
          popperClassName="launch-datepicker-popper"
          renderDayContents={renderDayContents}
        />
      </div>
      {value && (
        <div className="bg-accent/10 rounded-lg p-3">
          <p className="text-sm text-text-secondary">
            <span className="font-semibold">Scheduled launch:</span> {getDisplayText()}
          </p>
          {selectedCount > 0 && (
            <p className="text-xs text-text-tertiary mt-1">
              {selectedCount} {selectedCount === 1 ? 'product' : 'products'} already scheduled for
              this {isWeekly ? 'week' : 'day'}
            </p>
          )}
        </div>
      )}

      <style>{`
        .launch-datepicker-calendar {
          font-family: inherit;
          border: 1px solid var(--color-border-primary) !important;
          border-radius: 10px !important;
          background: var(--color-bg-elevated) !important;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15) !important;
          overflow: hidden;
          font-size: 0.8rem !important;
        }

        .launch-datepicker-calendar .react-datepicker__header {
          background: var(--color-bg-secondary) !important;
          border-bottom: 1px solid var(--color-border-secondary) !important;
          padding: 8px !important;
        }

        .launch-datepicker-calendar .react-datepicker__current-month,
        .launch-datepicker-calendar .react-datepicker-year-header {
          color: var(--color-text-primary) !important;
          font-weight: 600 !important;
          font-size: 0.85rem !important;
        }

        .launch-datepicker-calendar .react-datepicker__day-name {
          color: var(--color-text-tertiary) !important;
          font-weight: 500 !important;
          width: 1.75rem !important;
          margin: 0.1rem !important;
          font-size: 0.7rem !important;
        }

        .launch-datepicker-calendar .react-datepicker__day {
          color: var(--color-text-primary) !important;
          width: 1.75rem !important;
          height: 1.75rem !important;
          line-height: 1.75rem !important;
          margin: 0.1rem !important;
          border-radius: 6px !important;
          transition: all 0.15s ease !important;
          font-size: 0.75rem !important;
          position: relative;
        }

        .launch-datepicker-calendar .react-datepicker__day:hover {
          background: var(--color-bg-hover) !important;
        }

        .launch-datepicker-calendar .react-datepicker__day--selected,
        .launch-datepicker-calendar .react-datepicker__day--keyboard-selected {
          background: var(--color-accent) !important;
          color: white !important;
          font-weight: 600 !important;
        }

        .launch-datepicker-calendar .react-datepicker__day--in-range,
        .launch-datepicker-calendar .react-datepicker__day--in-selecting-range {
          background: var(--color-accent) !important;
          color: white !important;
          border-radius: 0 !important;
        }

        .launch-datepicker-calendar .react-datepicker__day--range-start {
          border-radius: 6px 0 0 6px !important;
        }

        .launch-datepicker-calendar .react-datepicker__day--range-end {
          border-radius: 0 6px 6px 0 !important;
        }

        .launch-datepicker-calendar .react-datepicker__day--disabled {
          color: var(--color-text-muted) !important;
          cursor: not-allowed !important;
        }

        .launch-datepicker-calendar .react-datepicker__day--disabled:hover {
          background: transparent !important;
        }

        .launch-datepicker-calendar .react-datepicker__day--outside-month {
          color: var(--color-text-muted) !important;
        }

        .launch-datepicker-calendar .react-datepicker__week-number {
          color: var(--color-accent) !important;
          font-weight: 600 !important;
          width: 1.5rem !important;
          margin: 0.1rem !important;
          font-size: 0.7rem !important;
        }

        .launch-datepicker-calendar .react-datepicker__navigation {
          top: 8px !important;
        }

        .launch-datepicker-calendar .react-datepicker__navigation-icon::before {
          border-color: var(--color-text-secondary) !important;
          border-width: 2px 2px 0 0 !important;
          width: 7px !important;
          height: 7px !important;
        }

        .launch-datepicker-calendar .react-datepicker__navigation:hover .react-datepicker__navigation-icon::before {
          border-color: var(--color-accent) !important;
        }

        .launch-datepicker-calendar .react-datepicker__month {
          margin: 0.3rem !important;
        }

        .launch-datepicker-popper {
          z-index: 100 !important;
        }

        .launch-datepicker-popper[data-placement^="bottom"] .react-datepicker__triangle::before,
        .launch-datepicker-popper[data-placement^="bottom"] .react-datepicker__triangle::after {
          border-bottom-color: var(--color-bg-elevated) !important;
        }

        .launch-datepicker-popper[data-placement^="top"] .react-datepicker__triangle::before,
        .launch-datepicker-popper[data-placement^="top"] .react-datepicker__triangle::after {
          border-top-color: var(--color-bg-elevated) !important;
        }
      `}</style>
    </div>
  );
};

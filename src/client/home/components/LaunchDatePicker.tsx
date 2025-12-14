import DatePicker from 'react-datepicker';
import { startOfWeek, endOfWeek, getWeek, getYear } from 'date-fns';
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
        />
      </div>
      {value && (
        <div className="bg-accent/10 rounded-lg p-3">
          <p className="text-sm text-text-secondary">
            <span className="font-semibold">Scheduled launch:</span> {getDisplayText()}
          </p>
        </div>
      )}

      <style>{`
        .launch-datepicker-calendar {
          font-family: inherit;
          border: 1px solid var(--color-border-primary) !important;
          border-radius: 12px !important;
          background: var(--color-bg-elevated) !important;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15) !important;
          overflow: hidden;
        }

        .launch-datepicker-calendar .react-datepicker__header {
          background: var(--color-bg-secondary) !important;
          border-bottom: 1px solid var(--color-border-secondary) !important;
          padding: 12px !important;
        }

        .launch-datepicker-calendar .react-datepicker__current-month,
        .launch-datepicker-calendar .react-datepicker-year-header {
          color: var(--color-text-primary) !important;
          font-weight: 600 !important;
          font-size: 1rem !important;
        }

        .launch-datepicker-calendar .react-datepicker__day-name {
          color: var(--color-text-tertiary) !important;
          font-weight: 500 !important;
          width: 2.2rem !important;
          margin: 0.2rem !important;
        }

        .launch-datepicker-calendar .react-datepicker__day {
          color: var(--color-text-primary) !important;
          width: 2.2rem !important;
          height: 2.2rem !important;
          line-height: 2.2rem !important;
          margin: 0.2rem !important;
          border-radius: 8px !important;
          transition: all 0.15s ease !important;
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
          border-radius: 8px 0 0 8px !important;
        }

        .launch-datepicker-calendar .react-datepicker__day--range-end {
          border-radius: 0 8px 8px 0 !important;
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
          width: 2rem !important;
          margin: 0.2rem !important;
        }

        .launch-datepicker-calendar .react-datepicker__navigation {
          top: 12px !important;
        }

        .launch-datepicker-calendar .react-datepicker__navigation-icon::before {
          border-color: var(--color-text-secondary) !important;
        }

        .launch-datepicker-calendar .react-datepicker__navigation:hover .react-datepicker__navigation-icon::before {
          border-color: var(--color-accent) !important;
        }

        .launch-datepicker-calendar .react-datepicker__month {
          margin: 0.5rem !important;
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

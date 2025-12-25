import DatePicker from 'react-datepicker';
import { startOfWeek, endOfWeek, getWeek, isSameWeek } from 'date-fns';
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
      const weekStart = startOfWeek(value, { weekStartsOn: 1 });
      const weekEnd = endOfWeek(value, { weekStartsOn: 1 });
      return `Week ${weekNum} (${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`;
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
          dayClassName={(date) => {
            if (!isWeekly || !value) return '';
            return isSameWeek(date, value, { weekStartsOn: 1 })
              ? 'react-datepicker__day--selected'
              : '';
          }}
          dateFormat={isWeekly ? "'W'w" : 'MMMM d, yyyy'}
          placeholderText={isWeekly ? 'Select a week' : 'Select a date'}
          className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer bg-bg-primary text-text-primary"
          calendarClassName="launch-datepicker-calendar"
          wrapperClassName="w-full"
          popperClassName="launch-datepicker-popper"
          withPortal
          portalId="datepicker-portal"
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
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1) !important;
          overflow: hidden;
          font-size: 0.8rem !important;
          padding: 4px !important;
        }

        .launch-datepicker-calendar .react-datepicker__header {
          background: transparent !important;
          border-bottom: none !important;
          padding-top: 4px !important;
        }

        .launch-datepicker-calendar .react-datepicker__current-month {
          color: var(--color-text-primary) !important;
          font-weight: 700 !important;
          font-size: 0.9rem !important;
          margin-bottom: 8px !important;
        }

        /* Continuous Bar Effect for Weekly Selection */
        ${
          isWeekly
            ? `
        .launch-datepicker-calendar .react-datepicker__week {
          display: flex;
          margin: 1px 0;
          border-radius: 6px;
          transition: background 0.2s ease;
        }
        .launch-datepicker-calendar .react-datepicker__week:has(.react-datepicker__day--selected) {
          background: var(--color-accent) !important;
        }
        .launch-datepicker-calendar .react-datepicker__week:has(.react-datepicker__day--selected) .react-datepicker__day--selected,
        .launch-datepicker-calendar .react-datepicker__week:has(.react-datepicker__day--selected) .react-datepicker__week-number {
          background: transparent !important;
          color: white !important;
        }
        .launch-datepicker-calendar .react-datepicker__week:hover:not(:has(.react-datepicker__day--selected)) {
          background: var(--color-bg-secondary) !important;
        }
        `
            : ''
        }

        .launch-datepicker-calendar .react-datepicker__day-name {
          color: var(--color-text-tertiary) !important;
          font-weight: 600 !important;
          width: 1.8rem !important;
          margin: 0.1rem !important;
          font-size: 0.7rem !important;
          text-transform: uppercase;
        }

        .launch-datepicker-calendar .react-datepicker__day {
          color: var(--color-text-primary) !important;
          width: 1.8rem !important;
          height: 1.8rem !important;
          line-height: 1.8rem !important;
          margin: 0.1rem !important;
          border-radius: 6px !important;
          transition: all 0.2s ease !important;
          font-size: 0.75rem !important;
          position: relative;
        }

        .launch-datepicker-calendar .react-datepicker__day:hover:not(.react-datepicker__day--selected) {
          background: var(--color-bg-hover) !important;
        }

        .launch-datepicker-calendar .react-datepicker__day--selected,
        .launch-datepicker-calendar .react-datepicker__day--keyboard-selected {
          background: var(--color-accent) !important;
          color: white !important;
          font-weight: 700 !important;
        }

        /* In weekly mode, unify the row */
        ${
          isWeekly
            ? `
          .launch-datepicker-calendar .react-datepicker__day {
            margin: 0 !important;
            border-radius: 0 !important;
            flex: 1;
            background: transparent !important;
          }
          .launch-datepicker-calendar .react-datepicker__week-number {
            margin: 0 !important;
            border-radius: 0 !important;
            width: 1.8rem !important;
            height: 1.8rem !important;
            line-height: 1.8rem !important;
            display: flex;
            align-items: center;
            justify-content: center;
            color: var(--color-accent) !important;
            font-weight: 600 !important;
          }
        `
            : ''
        }

        .launch-datepicker-calendar .react-datepicker__day--disabled {
          color: var(--color-text-muted) !important;
          cursor: not-allowed !important;
          opacity: 0.4 !important;
        }

        .launch-datepicker-calendar .react-datepicker__day--disabled:hover {
          background: transparent !important;
        }

        .launch-datepicker-calendar .react-datepicker__day--outside-month {
          color: var(--color-text-muted) !important;
        }

        .launch-datepicker-calendar .react-datepicker__navigation {
          top: 10px !important;
        }

        .launch-datepicker-calendar .react-datepicker__navigation-icon::before {
          border-color: var(--color-text-secondary) !important;
          border-width: 2px 2px 0 0 !important;
          width: 7px !important;
          height: 7px !important;
        }

        .launch-datepicker-calendar .react-datepicker__month {
          margin: 0.2rem !important;
        }

        .launch-datepicker-popper {
          z-index: 100 !important;
        }

        .launch-datepicker-popper[data-placement^="bottom"] .react-datepicker__triangle::before,
        .launch-datepicker-popper[data-placement^="bottom"] .react-datepicker__triangle::after {
          border-bottom-color: var(--color-bg-elevated) !important;
        }
      `}</style>
    </div>
  );
};

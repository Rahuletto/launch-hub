import DatePicker from 'react-datepicker';
import { getWeek, isSameWeek, isSameDay } from 'date-fns';
import 'react-datepicker/dist/react-datepicker.css';
import {
  getPSTWeekStart,
  getPSTWeekEnd,
  formatPSTDateRange,
  formatPSTDate,
  getTodayUTC,
  toPST,
  MONTHS,
} from '../utils/pst';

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

    
    
    
    const normalizedDate = new Date(Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      8, 0, 0, 0
    ));

    if (isWeekly) {
      const weekStart = getPSTWeekStart(normalizedDate);
      const weekEnd = getPSTWeekEnd(normalizedDate);
      onChange(weekStart, weekStart, weekEnd);
    } else {
      onChange(normalizedDate);
    }
  };

  const getDisplayText = () => {
    if (!value) return '';
    if (isWeekly) {
      return `Week ${getWeek(value, { weekStartsOn: 1 })} (${formatPSTDateRange(value)})`;
    }
    return formatPSTDate(value);
  };

  return (
    <div className="flex flex-col gap-2">
      {label && <label className="block text-sm font-semibold">{label}</label>}
      <div className="launch-datepicker-wrapper">
        <DatePicker
          selected={value}
          onChange={handleChange}
          showWeekPicker={isWeekly}
          showWeekNumbers={isWeekly}
          calendarStartDay={1}
          minDate={minDate ?? getTodayUTC()}
          timeZone="America/Los_Angeles"
          dayClassName={(date) => {
            const classes: string[] = [];
            // Mark today in PST
            const todayPST = getTodayUTC();
            if (isSameDay(date, todayPST)) {
              classes.push('pst-today');
            }
            // Weekly selection
            if (isWeekly && value && isSameWeek(date, value, { weekStartsOn: 1 })) {
              classes.push('react-datepicker__day--selected');
            }
            return classes.join(' ');
          }}
          dateFormat={isWeekly ? "'W'w" : 'MMMM d, yyyy'}
          placeholderText={isWeekly ? 'Select a week' : 'Select a date'}
          className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer bg-bg-primary text-text-primary"
          calendarClassName="launch-datepicker-calendar"
          wrapperClassName="w-full"
          popperClassName="launch-datepicker-popper"
          withPortal
          portalId="datepicker-portal"
          selectsMultiple={false}
          selectsRange={false}
        />
      </div>
      {value && (
        <div className="bg-accent/10 rounded-lg p-3">
          <p className="text-sm text-text-secondary">
            <span className="font-semibold">Scheduled launch:</span> {getDisplayText()}
          </p>
          <p className="text-xs text-text-muted mt-1">
            {(() => {
              const pst = toPST(value);
              const startMonth = MONTHS[pst.getUTCMonth()];
              const startDay = pst.getUTCDate();
              const startYear = pst.getUTCFullYear();

              if (isWeekly) {
                const weekEnd = getPSTWeekEnd(value);
                const endPst = toPST(weekEnd);
                const endMonth = MONTHS[endPst.getUTCMonth()];
                const endDay = endPst.getUTCDate();
                const endYear = endPst.getUTCFullYear();
                return `Voting window starts at ${startMonth} ${startDay}, ${startYear} 12:00AM PST and ends at ${endMonth} ${endDay}, ${endYear} 11:59PM PST`;
              } else {
                return `Voting window starts at ${startMonth} ${startDay}, ${startYear} 12:00AM PST and ends at ${startMonth} ${startDay}, ${startYear} 11:59PM PST`;
              }
            })()}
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

        ${isWeekly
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
          color: var(--color-text-primary) !important;
        }

        /* Hide the default local-time today indicator */
        .launch-datepicker-calendar .react-datepicker__day--today:not(.pst-today) {
          background: transparent !important;
          font-weight: normal !important;
        }

        /* Style PST-based today */
        .launch-datepicker-calendar .pst-today {
          background: var(--color-accent) !important;
          color: white !important;
          font-weight: 600 !important;
        }

        ${isWeekly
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

import { shortWeekday, weekdayNames, WEEKDAYS } from './weekdays';

/** Seven fixed slots, so weekday patterns line up down a column of shifts. */
export function WeekdayStrip({ days }: { days: number[] }) {
  return (
    <span role="img" aria-label={weekdayNames(days)} title={weekdayNames(days)} className="flex gap-0.5">
      {WEEKDAYS.map((day, index) => (
        <span
          key={day}
          aria-hidden="true"
          className={`flex h-7 w-7 items-center justify-center rounded text-xs ${
            days.includes(index)
              ? 'bg-gray-200 font-semibold text-gray-900'
              : 'text-gray-500'
          }`}
        >
          {shortWeekday(index)}
        </span>
      ))}
    </span>
  );
}

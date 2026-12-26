import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from '@heroicons/react/20/solid';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { CalendarException } from '@/services/calendar';
import { translate as t } from '@/i18n';
import { formatApiDate, formatDate } from '@/utils/date';
import { describeException, kindLabel } from './exceptions';
import { KindIcon } from './KindIcon';
import { shortWeekday, WEEKDAYS } from './weekdays';

interface MonthGridProps {
  /** The grid shows this day's month, and keyboard focus enters the grid here. */
  focusDate: Date;
  /** Day to outline, e.g. the one just picked from the list. */
  highlightDate: string | null;
  onFocusDateChange: (date: Date) => void;
  exceptions: CalendarException[];
  unitNames: Map<string, string>;
  /** Weekdays (0 is Monday) on which at least one active shift runs; undefined if unknown. */
  shiftWeekdays: Set<number> | undefined;
  canEdit: boolean;
  onAdd: (date: string) => void;
  onEdit: (exception: CalendarException) => void;
}

const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

export function MonthGrid({
  focusDate,
  highlightDate,
  onFocusDateChange,
  exceptions,
  unitNames,
  shiftWeekdays,
  canEdit,
  onAdd,
  onEdit,
}: MonthGridProps) {
  const tableRef = useRef<HTMLTableElement>(null);
  const today = formatApiDate();
  const focusKey = formatApiDate(focusDate);
  const monthStart = startOfMonth(focusDate);
  const days = eachDayOfInterval({
    start: startOfWeek(monthStart, { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(monthStart), { weekStartsOn: 1 }),
  });
  const weeks = Array.from({ length: days.length / 7 }, (_, index) =>
    days.slice(index * 7, index * 7 + 7)
  );
  const byDate = new Map<string, CalendarException[]>();
  for (const exception of exceptions) {
    const list = byDate.get(exception.exception_date) ?? [];
    byDate.set(exception.exception_date, [...list, exception]);
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, day: Date) => {
    const step = KEY_STEPS[event.key];
    const target =
      step !== undefined
        ? addDays(day, step)
        : event.key === 'PageUp'
          ? addMonths(day, -1)
          : event.key === 'PageDown'
            ? addMonths(day, 1)
            : undefined;
    if (target === undefined) return;
    event.preventDefault();
    onFocusDateChange(target);
    requestAnimationFrame(() =>
      tableRef.current
        ?.querySelector<HTMLButtonElement>(`[data-day="${formatApiDate(target)}"]`)
        ?.focus()
    );
  };

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex items-center gap-1 border-b border-border px-4 py-3 sm:px-5">
        <h2 aria-live="polite" className="mr-auto font-semibold sm:text-lg">
          {formatDate(formatApiDate(monthStart), 'LLLL yyyy')}
        </h2>
        <Button type="button" variant="ghost" size="sm" onClick={() => onFocusDateChange(new Date())}>
          {t('Today')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="!px-2"
          aria-label={t('Previous month')}
          onClick={() => onFocusDateChange(addMonths(monthStart, -1))}
        >
          <ChevronLeftIcon className="h-5 w-5" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="!px-2"
          aria-label={t('Next month')}
          onClick={() => onFocusDateChange(addMonths(monthStart, 1))}
        >
          <ChevronRightIcon className="h-5 w-5" aria-hidden="true" />
        </Button>
      </div>
      <table
        ref={tableRef}
        aria-label={formatDate(formatApiDate(monthStart), 'LLLL yyyy')}
        className="w-full table-fixed border-collapse"
      >
        <thead className="border-b border-border bg-gray-50 text-sm text-gray-500">
          <tr>
            {WEEKDAYS.map((day, index) => (
              <th key={day} scope="col" abbr={t(day)} className="px-1 py-2 text-left font-medium sm:px-3">
                <span className="hidden md:inline">{t(day)}</span>
                <span className="md:hidden">{shortWeekday(index)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={formatApiDate(week[0])} className="border-b border-border last:border-b-0">
              {week.map((day, weekday) => {
                const key = formatApiDate(day);
                const items = byDate.get(key) ?? [];
                const orgWide = items.find((item) => item.unit_id === null);
                const inMonth = isSameMonth(day, monthStart);
                const worksAnyway = items.some((item) => item.kind === 'working_day');
                const isOff =
                  !worksAnyway &&
                  (orgWide !== undefined ||
                    (shiftWeekdays !== undefined && !shiftWeekdays.has(weekday)));
                const isFocus = key === focusKey;
                return (
                  <td
                    key={key}
                    aria-current={key === today ? 'date' : undefined}
                    className={`group relative h-20 border-l border-border p-1 align-top first:border-l-0 sm:h-28 sm:p-2 2xl:h-32 min-[2200px]:h-40 ${
                      isOff ? 'bg-gray-100' : ''
                    } ${key === highlightDate ? 'ring-2 ring-inset ring-primary-500' : ''}`}
                  >
                    {canEdit && (
                      <button
                        type="button"
                        data-day={key}
                        tabIndex={isFocus ? 0 : -1}
                        aria-label={t('Add exception on {{date}}', { date: formatDate(key, 'PPPP') })}
                        className="absolute inset-0 focus-visible:z-10 focus-visible:outline-offset-[-2px]"
                        onKeyDown={(event) => handleKeyDown(event, day)}
                        onClick={() => {
                          onFocusDateChange(day);
                          onAdd(key);
                        }}
                      />
                    )}
                    <div className="pointer-events-none relative flex flex-col gap-1">
                      <div className="flex h-6 items-center justify-between text-sm">
                        <time
                          dateTime={key}
                          className={
                            key === today
                              ? 'flex h-6 min-w-6 items-center justify-center rounded-full bg-primary-600 px-1 font-semibold text-white'
                              : inMonth
                                ? 'px-1 font-medium text-gray-900'
                                : 'px-1 text-gray-500'
                          }
                        >
                          {day.getDate()}
                        </time>
                        {canEdit && (
                          <PlusIcon
                            className="hidden h-4 w-4 text-gray-500 group-hover:block"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      {items.map((item) => {
                        const text = `${item.name}, ${describeException(item, unitNames)}`;
                        const chipClass = `flex w-full min-w-0 items-start justify-center gap-1.5 rounded-md border px-1 py-1 text-left text-xs sm:justify-start sm:px-2 ${
                          item.kind === 'holiday'
                            ? 'border-gray-700 bg-gray-700 text-white'
                            : 'border-gray-400 bg-white text-gray-900'
                        }`;
                        const content = (
                          <>
                            <KindIcon kind={item.kind} />
                            <span className="hidden min-w-0 sm:block">
                              <span className="block truncate font-medium">{item.name}</span>
                              <span className="block truncate opacity-85">
                                {item.unit_id === null
                                  ? kindLabel(item)
                                  : describeException(item, unitNames)}
                              </span>
                            </span>
                          </>
                        );
                        return canEdit ? (
                          <button
                            key={item.id}
                            type="button"
                            title={text}
                            aria-label={t('Edit {{name}}', { name: text })}
                            className={`pointer-events-auto z-10 ${chipClass} ${
                              item.kind === 'holiday' ? 'hover:bg-gray-800' : 'hover:bg-gray-50'
                            }`}
                            onClick={() => onEdit(item)}
                          >
                            {content}
                          </button>
                        ) : (
                          <div key={item.id} title={text} className={`pointer-events-auto ${chipClass}`}>
                            {content}
                            <span className="sr-only sm:hidden">{text}</span>
                          </div>
                        );
                      })}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border px-5 py-3 text-sm text-gray-600">
        <li className="flex items-center gap-2">
          <span className="flex rounded bg-gray-700 p-0.5 text-white">
            <KindIcon kind="holiday" />
          </span>
          {t('Holiday')}
        </li>
        <li className="flex items-center gap-2">
          <span className="flex rounded border border-gray-400 bg-white p-0.5 text-gray-900">
            <KindIcon kind="working_day" />
          </span>
          {t('Working day')}
        </li>
        <li className="flex items-center gap-2">
          <span className="h-5 w-5 rounded border border-border bg-gray-100" aria-hidden="true" />
          {t('Nobody scheduled')}
        </li>
      </ul>
    </Card>
  );
}

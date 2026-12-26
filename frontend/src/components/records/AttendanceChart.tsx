import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { axisTicks, type PeriodTotals } from '@/components/records/reportData';
import { formatAxisDate, formatNumber, formatShare } from '@/components/records/format';
import { translate as t } from '@/i18n';
import { formatDate, formatDisplayDate } from '@/utils/date';

interface AttendanceChartProps {
  columns: PeriodTotals[];
  isWeekly: boolean;
  today: string;
}

const segments = [
  { key: 'onTime', label: 'On time', color: 'bg-green-600' },
  { key: 'late', label: 'Late', color: 'bg-yellow-500' },
] as const;

function columnTitle(column: PeriodTotals): string {
  return column.from === column.to
    ? formatDate(column.from, 'EEE, PP')
    : `${formatDisplayDate(column.from)} – ${formatDisplayDate(column.to)}`;
}

function columnSummary(column: PeriodTotals): string {
  if (column.scheduled === 0) return `${columnTitle(column)}: ${t('No one scheduled')}`;
  return `${columnTitle(column)}: ${[
    `${t('Attendance rate')} ${formatShare(column.checkIns, column.scheduled)}`,
    `${t('On time')} ${column.onTime}`,
    `${t('Late')} ${column.late}`,
    `${t('Absent')} ${column.absent}`,
    `${t('Scheduled')} ${column.scheduled}`,
  ].join(', ')}`;
}

/** Scheduled shifts as a pale column, filled by the people who actually came. */
export function AttendanceChart({ columns, isWeekly, today }: AttendanceChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const ticks = axisTicks(Math.max(0, ...columns.map((column) => column.scheduled)));
  const top = ticks[ticks.length - 1];
  const labelEvery = Math.ceil(columns.length / 11);
  const narrowLabelEvery = labelEvery * Math.ceil(columns.length / labelEvery / 4);
  const activeColumn = active === null ? undefined : columns[active];

  const handleKeyDown = (event: KeyboardEvent) => {
    const last = columns.length - 1;
    const current = active ?? last;
    const next: Record<string, number | null> = {
      ArrowLeft: Math.max(0, current - 1),
      ArrowRight: Math.min(last, current + 1),
      Home: 0,
      End: last,
      Escape: null,
    };
    if (!(event.key in next)) return;
    event.preventDefault();
    setActive(next[event.key]);
  };

  return (
    <figure className="px-5 pb-4 pt-5">
      <div className="relative ml-9 h-60 2xl:h-64">
        {ticks.map((tick) => (
          <div
            key={tick}
            className={`absolute inset-x-0 border-t ${tick === 0 ? 'border-gray-300' : 'border-gray-100'}`}
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            <span className="absolute right-full -translate-y-1/2 pr-2 text-xs tabular-nums text-gray-500">
              {formatNumber(tick)}
            </span>
          </div>
        ))}
        <div
          role="group"
          tabIndex={0}
          aria-label={t('Attendance chart. Use the arrow keys to read each column.')}
          className="absolute inset-0 flex rounded-sm"
          onKeyDown={handleKeyDown}
          onFocus={() => setActive((current) => current ?? columns.length - 1)}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
        >
          {columns.map((column, index) => (
            <div
              key={column.from}
              className="flex h-full min-w-0 flex-1 items-end justify-center px-px"
              onPointerEnter={() => setActive(index)}
            >
              <div
                className={`relative w-full max-w-4.5 overflow-hidden rounded-t ${
                  active === index ? 'bg-gray-300' : 'bg-gray-200'
                }`}
                style={{ height: `${(column.scheduled / top) * 100}%` }}
              >
                <div className="absolute inset-0 flex flex-col-reverse gap-0.5">
                  {segments
                    .filter((segment) => column[segment.key] > 0)
                    .map((segment) => (
                      <div
                        key={segment.key}
                        className={`shrink-0 last:rounded-t ${segment.color}`}
                        style={{ height: `${(column[segment.key] / column.scheduled) * 100}%` }}
                      />
                    ))}
                </div>
              </div>
            </div>
          ))}
        </div>
        {activeColumn !== undefined && active !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 w-52 rounded-lg border border-border bg-surface p-3 text-sm shadow-lg"
            style={
              active < columns.length / 2
                ? { left: `calc(${((active + 0.5) / columns.length) * 100}% + 1rem)` }
                : { right: `calc(${(1 - (active + 0.5) / columns.length) * 100}% + 1rem)` }
            }
          >
            <p className="font-medium">{columnTitle(activeColumn)}</p>
            {activeColumn.scheduled === 0 ? (
              <p className="mt-1 text-gray-500">{t('No one scheduled')}</p>
            ) : (
              <>
                <p className="mt-1">
                  <span className="text-lg font-semibold">
                    {formatShare(activeColumn.checkIns, activeColumn.scheduled)}
                  </span>{' '}
                  <span className="text-gray-500">
                    {t('of {{count}} scheduled', { count: activeColumn.scheduled })}
                  </span>
                </p>
                <ul className="mt-2 space-y-1">
                  {[
                    { label: t('On time'), value: activeColumn.onTime, color: 'bg-green-600' },
                    { label: t('Late'), value: activeColumn.late, color: 'bg-yellow-500' },
                    { label: t('Absent'), value: activeColumn.absent, color: 'bg-gray-300' },
                  ].map((row) => (
                    <li key={row.label} className="flex items-center gap-2">
                      <span className={`h-3.5 w-[3px] rounded-full ${row.color}`} aria-hidden="true" />
                      <span className="text-gray-500">{row.label}</span>
                      <span className="ml-auto font-semibold tabular-nums">{row.value}</span>
                    </li>
                  ))}
                </ul>
                {activeColumn.to >= today && (
                  <p className="mt-2 border-t border-border pt-2 text-gray-500">
                    {t('Today is still in progress')}
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </div>
      <div className="ml-9 mt-2 flex text-xs tabular-nums text-gray-500" aria-hidden="true">
        {columns.map((column, index) => {
          const fromLast = columns.length - 1 - index;
          return (
            <span key={column.from} className="relative h-4 min-w-0 flex-1">
              {fromLast % labelEvery === 0 && (
                <span
                  className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap ${
                    fromLast % narrowLabelEvery === 0 ? '' : 'hidden md:inline'
                  }`}
                >
                  {formatAxisDate(column.from, columns.length <= 14 && !isWeekly)}
                </span>
              )}
            </span>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {activeColumn === undefined ? '' : columnSummary(activeColumn)}
      </p>
    </figure>
  );
}

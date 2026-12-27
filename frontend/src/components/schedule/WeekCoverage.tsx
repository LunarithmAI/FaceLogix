import { TimeAxis } from '@/components/attendance/TimeTrack';
import { Card } from '@/components/ui/Card';
import type { Shift } from '@/types/shift';
import { translate as t } from '@/i18n';
import { formatClock } from '@/utils/timeTrack';
import { coverageForWeekday, DAY } from './coverage';
import { CoverageTrack } from './ShiftTrack';
import { WEEKDAYS } from './weekdays';

const legend = [
  { label: '1 shift', tone: 'bg-gray-200' },
  { label: '2 shifts', tone: 'bg-gray-400' },
  { label: '3 or more', tone: 'bg-gray-600' },
];

/** The regular week as one picture: where shifts overlap and where nothing runs. */
export function WeekCoverage({ shifts }: { shifts: Shift[] }) {
  const active = shifts.filter((shift) => shift.is_active);
  return (
    <Card padding="none" className="h-full">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-border px-5 py-4">
        <h2 className="font-semibold">{t('Weekly coverage')}</h2>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
          {legend.map((item) => (
            <li key={item.label} className="flex items-center gap-1.5">
              <span className={`h-3 w-4 rounded-sm ${item.tone}`} aria-hidden="true" />
              {t(item.label)}
            </li>
          ))}
        </ul>
      </div>
      <div className="px-5 pb-4 pt-3">
        <ol>
          {WEEKDAYS.map((day, index) => {
            const segments = coverageForWeekday(active, index);
            const gaps = segments.filter((segment) => segment.count === 0);
            const gapText =
              gaps.length === 0
                ? t('No gaps')
                : gaps.length === segments.length
                  ? t('No shifts')
                  : t('Gap {{hours}}', {
                      hours: gaps
                        .map((gap) => `${formatClock(gap.start)}–${formatClock(gap.end)}`)
                        .join(', '),
                    });
            return (
              <li
                key={day}
                className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-0.5 py-1 text-sm sm:grid-cols-[6rem_minmax(0,1fr)_11rem]"
              >
                <span className="font-medium">{t(day)}</span>
                <span
                  className={`tabular-nums sm:order-last sm:text-right ${
                    gaps.length === 0 ? 'text-gray-500' : 'text-gray-900'
                  }`}
                >
                  {gapText}
                </span>
                <div className="col-span-2 sm:col-span-1">
                  <CoverageTrack segments={segments} label={`${t(day)}: ${gapText}`} />
                </div>
              </li>
            );
          })}
        </ol>
        <div className="mt-1 sm:ml-[7.25rem] sm:mr-[12.25rem]">
          <TimeAxis domain={DAY} />
        </div>
      </div>
    </Card>
  );
}

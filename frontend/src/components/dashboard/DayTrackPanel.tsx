import { TimeAxis, TimeTrack } from '@/components/attendance/TimeTrack';
import type { TrackMark } from '@/components/attendance/TimeTrack';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/ui/Loading';
import { EmptyState } from '@/components/ui/StateMessage';
import type { DailyAttendanceUser } from '@/types/attendance';
import type { Shift } from '@/types/shift';
import { translate as t } from '@/i18n';
import { formatClock, formatShiftHours, minutesOnDay, shiftWindow, trackDomain } from '@/utils/timeTrack';

interface DayTrackPanelProps {
  roster: DailyAttendanceUser[];
  shifts: Shift[];
  day: string;
  now: number;
  isPending: boolean;
  error: Error | null;
}

const legend = [
  { label: 'On time', color: 'bg-green-600' },
  { label: 'Late', color: 'bg-yellow-500' },
];

export function DayTrackPanel({ roster, shifts, day, now, isPending, error }: DayTrackPanelProps) {
  const rows = shifts
    .map((shift) => ({
      shift,
      people: roster.filter((person) => person.shift_id === shift.id && person.scheduled),
    }))
    .filter((row) => row.people.length > 0)
    .sort((a, b) => shiftWindow(a.shift).start - shiftWindow(b.shift).start);
  const domain = trackDomain(rows.map((row) => shiftWindow(row.shift)));

  return (
    <Card padding="none" className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-border px-5 py-4">
        <h2 className="font-semibold">{t('Arrivals by shift')}</h2>
        <ul className="flex gap-4 text-sm text-gray-600">
          {legend.map((item) => (
            <li key={item.label} className="flex items-center gap-1.5">
              <span className={`h-3.5 w-[3px] rounded-full ${item.color}`} aria-hidden="true" />
              {t(item.label)}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-4 rounded-sm bg-gray-200" aria-hidden="true" />
            {t('Shift hours')}
          </li>
        </ul>
      </div>
      {error !== null ? (
        <EmptyState title={t('Shift timeline unavailable')} description={t(error.message)} />
      ) : isPending ? (
        <Loading className="py-16" text={t('Loading roster...')} />
      ) : rows.length === 0 ? (
        <EmptyState title={t('No users are scheduled for this day')} />
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-5 px-5 py-5">
          {rows.map(({ shift, people }) => {
            const present = people.filter((person) => person.check_in !== null);
            const marks: TrackMark[] = present.flatMap((person) => {
              if (person.check_in === null) return [];
              const minute = minutesOnDay(person.check_in.event_time, day);
              return [
                {
                  id: person.user_id,
                  minute,
                  tone: person.status === 'late' ? 'late' : 'on_time',
                  label: `${person.user_name} ${formatClock(minute)}`,
                },
              ];
            });
            return (
              <div
                key={shift.id}
                className="grid items-center gap-x-5 gap-y-2 sm:grid-cols-[8.5rem_minmax(0,1fr)_3.5rem]"
              >
                <div className="flex items-baseline justify-between gap-3 sm:block">
                  <p className="truncate font-medium">{shift.name}</p>
                  <p className="text-sm tabular-nums text-gray-500">{formatShiftHours(shift)}</p>
                </div>
                <TimeTrack
                  size="lg"
                  domain={domain}
                  window={shiftWindow(shift)}
                  marks={marks}
                  now={now}
                  label={t('{{shift}}: {{present}} of {{scheduled}} checked in', {
                    shift: shift.name,
                    present: present.length,
                    scheduled: people.length,
                  })}
                />
                <p className="hidden text-right tabular-nums sm:block">
                  <span className="font-semibold">{present.length}</span>
                  <span className="text-gray-500">/{people.length}</span>
                </p>
              </div>
            );
          })}
          <div className="sm:mx-[9.75rem] sm:mr-[4.75rem]">
            <TimeAxis domain={domain} now={now} />
          </div>
        </div>
      )}
    </Card>
  );
}

import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { TimeAxis, TimeTrack } from '@/components/attendance/TimeTrack';
import type { TrackTone } from '@/components/attendance/TimeTrack';
import {
  currentScheduleDay,
  runsOn,
  toAttendedDays,
  type AttendedDay,
} from '@/components/records/ownAttendance';
import { shiftDay } from '@/components/records/format';
import { useMinuteClock } from '@/components/records/useMinuteClock';
import { AttendanceStatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/ui/Loading';
import { EmptyState, ErrorState } from '@/components/ui/StateMessage';
import { Table, TableBody, TableHead, Td, Th, Tr } from '@/components/ui/Table';
import { reportsApi } from '@/services/reports';
import type { AttendanceLog } from '@/types/attendance';
import type { ShiftSummary } from '@/types/shift';
import { translate as t } from '@/i18n';
import { formatDate, formatDuration, formatTime } from '@/utils/date';
import { formatClock, minutesOnDay, shiftWindow, trackDomain } from '@/utils/timeTrack';

const HISTORY_DAYS = 14;

function toneOf(checkIn: AttendanceLog | null): TrackTone {
  if (checkIn?.status === 'late') return 'late';
  return checkIn?.status === 'on_time' ? 'on_time' : 'neutral';
}

function workedMinutes(day: AttendedDay): number | null {
  if (day.checkIn === null || day.checkOut === null) return null;
  // Whole minutes at both ends, so the total agrees with the HH:mm times beside it.
  const minutes =
    Math.floor(minutesOnDay(day.checkOut.timestamp, day.date)) -
    Math.floor(minutesOnDay(day.checkIn.timestamp, day.date));
  return minutes >= 0 ? minutes : null;
}

/** Shift hours against recorded hours; `now` extends the bar of a day still being worked. */
function DayTrack({
  day,
  shift,
  now,
  size,
}: {
  day: AttendedDay;
  shift: ShiftSummary | null;
  now?: number;
  size?: 'sm' | 'lg';
}) {
  // Only the current shift's hours are known; days worked on an earlier shift get no band.
  const recordedShift = (day.checkIn ?? day.checkOut)?.shift_id;
  const window =
    shift !== null && (recordedShift === undefined ? runsOn(shift, day.date) : recordedShift === shift.id)
      ? shiftWindow(shift)
      : undefined;
  const domain = trackDomain(shift === null ? [] : [shiftWindow(shift)]);
  const start = day.checkIn === null ? null : minutesOnDay(day.checkIn.timestamp, day.date);
  const end = day.checkOut === null ? now : minutesOnDay(day.checkOut.timestamp, day.date);
  const tone = toneOf(day.checkIn);
  const label = [
    window === undefined
      ? null
      : `${t('Shift hours')} ${formatClock(window.start)}–${formatClock(window.end)}`,
    day.checkIn === null ? null : `${t('Check In')} ${formatTime(day.checkIn.timestamp)}`,
    day.checkOut === null ? null : `${t('Check Out')} ${formatTime(day.checkOut.timestamp)}`,
  ]
    .filter((part) => part !== null)
    .join(', ');
  return (
    <TimeTrack
      domain={domain}
      window={window}
      size={size}
      now={now}
      worked={start !== null && end !== undefined && end > start ? { start, end, tone } : undefined}
      marks={
        start !== null && end === undefined
          ? [{ id: day.date, minute: start, tone, label }]
          : undefined
      }
      label={label === '' ? t('No attendance recorded') : label}
    />
  );
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold leading-none tracking-tight sm:text-4xl">{children}</dd>
    </div>
  );
}

function todayNote(day: AttendedDay, shift: ShiftSummary | null, now: number): string {
  if (day.checkOut !== null) return t('You have checked out for this shift.');
  if (day.checkIn !== null) return t('You are checked in.');
  if (shift === null) return t('No shift is assigned to you.');
  if (!runsOn(shift, day.date)) return t('Your shift does not usually run today.');
  const start = shiftWindow(shift).start;
  return now < start + shift.late_grace_minutes
    ? t('Your shift starts at {{time}}.', { time: formatClock(start) })
    : t('No check-in recorded yet.');
}

interface OwnAttendanceProps {
  userId: string;
  shift: ShiftSummary | null;
}

export function OwnAttendance({ userId, shift }: OwnAttendanceProps) {
  const clock = useMinuteClock();
  const currentDay = currentScheduleDay(shift, clock);
  const params = {
    user_id: userId,
    from_date: shiftDay(currentDay, -HISTORY_DAYS),
    to_date: currentDay,
    page_size: 100,
  };
  const logsQuery = useQuery({
    queryKey: ['attendance', 'own', params],
    queryFn: ({ signal }) => reportsApi.getAttendanceLogs(params, signal),
    refetchInterval: 60_000,
  });

  if (logsQuery.error !== null) {
    return (
      <Card>
        <ErrorState
          message={t(logsQuery.error.message)}
          onRetry={() => void logsQuery.refetch()}
        />
      </Card>
    );
  }
  if (logsQuery.isPending) {
    return (
      <Card>
        <Loading className="py-24" text={t('Loading your attendance...')} />
      </Card>
    );
  }

  const days = toAttendedDays(logsQuery.data.items);
  const today = days.find((day) => day.date === currentDay) ?? {
    date: currentDay,
    checkIn: null,
    checkOut: null,
  };
  const history = days.filter((day) => day.date !== currentDay);
  const now = Math.floor(minutesOnDay(clock, currentDay));
  const domain = trackDomain(shift === null ? [] : [shiftWindow(shift)]);
  const runningMinutes =
    today.checkIn === null
      ? null
      : (workedMinutes(today) ??
        Math.max(0, now - Math.floor(minutesOnDay(today.checkIn.timestamp, currentDay))));

  return (
    <div className="space-y-5">
      <Card padding="none">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border px-5 py-4">
          <h2 className="font-semibold first-letter:uppercase">
            {formatDate(currentDay, 'EEEE, PP')}
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
            {todayNote(today, shift, now)}
            {today.checkIn !== null && <AttendanceStatusBadge status={today.checkIn.status} />}
            {today.checkOut?.status === 'early_departure' && (
              <AttendanceStatusBadge status="early_departure" />
            )}
          </div>
        </div>
        <div className="p-5">
          <dl className="grid grid-cols-3 gap-4 sm:flex sm:gap-14">
            <Figure label={t('In')}>
              {today.checkIn === null ? '–' : formatTime(today.checkIn.timestamp)}
            </Figure>
            <Figure label={t('Out')}>
              {today.checkOut === null ? '–' : formatTime(today.checkOut.timestamp)}
            </Figure>
            <Figure label={today.checkOut === null ? t('So far') : t('Hours worked')}>
              {runningMinutes === null
                ? '–'
                : `${Math.floor(runningMinutes / 60)}:${String(runningMinutes % 60).padStart(2, '0')}`}
            </Figure>
          </dl>
          <div className="mt-6 px-4">
            <DayTrack
              day={today}
              shift={shift}
              now={today.checkOut === null ? now : undefined}
              size="lg"
            />
            <div className="mt-2">
              <TimeAxis domain={domain} now={today.checkOut === null ? now : undefined} />
            </div>
          </div>
        </div>
      </Card>

      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold">{t('Your last {{count}} days', { count: HISTORY_DAYS })}</h2>
          <p className="text-sm text-gray-500">
            {t('Days with a recorded check-in or check-out')}
          </p>
        </div>
        {history.length === 0 ? (
          <EmptyState
            title={t('No attendance recorded')}
            description={t('Your check-ins and check-outs appear here after you use a kiosk.')}
          />
        ) : (
          <Table label={t('Your attendance')}>
            <TableHead>
              <Th>{t('Date')}</Th>
              <Th align="right">{t('In')}</Th>
              <Th align="right">{t('Out')}</Th>
              <Th align="right">{t('Hours worked')}</Th>
              <Th className="relative w-1/2 min-w-72">
                <span className="sr-only">{t('Shift hours and recorded hours')}</span>
                <TimeAxis domain={domain} />
              </Th>
              <Th>{t('Status')}</Th>
            </TableHead>
            <TableBody>
              {history.map((day) => {
                const minutes = workedMinutes(day);
                return (
                  <Tr key={day.date}>
                    <Td className="whitespace-nowrap font-medium text-gray-900 first-letter:uppercase">
                      {formatDate(day.date, 'EEE, d MMM')}
                    </Td>
                    <Td align="right" className="font-medium text-gray-900">
                      {day.checkIn === null ? '–' : formatTime(day.checkIn.timestamp)}
                    </Td>
                    <Td align="right" className="font-medium text-gray-900">
                      {day.checkOut === null ? '–' : formatTime(day.checkOut.timestamp)}
                    </Td>
                    <Td align="right" className="whitespace-nowrap">
                      {minutes === null ? '–' : formatDuration(minutes)}
                    </Td>
                    <Td>
                      <DayTrack day={day} shift={shift} />
                    </Td>
                    <Td className="whitespace-nowrap">
                      <span className="flex items-center gap-2">
                        {day.checkIn !== null && (
                          <AttendanceStatusBadge status={day.checkIn.status} />
                        )}
                        {day.checkOut?.status === 'early_departure' && (
                          <AttendanceStatusBadge status="early_departure" />
                        )}
                        {day.checkOut === null && (
                          <span className="text-gray-500">{t('No check-out')}</span>
                        )}
                      </span>
                    </Td>
                  </Tr>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}

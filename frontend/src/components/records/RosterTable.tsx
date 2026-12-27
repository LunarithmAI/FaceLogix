import type { ReactNode } from 'react';
import { ChevronDownIcon, EllipsisHorizontalIcon } from '@heroicons/react/20/solid';
import { TimeAxis, TimeTrack } from '@/components/attendance/TimeTrack';
import { AttendanceStatusBadge, Badge } from '@/components/ui/Badge';
import { DisclosureMenu, disclosureMenuItemClass } from '@/components/ui/DisclosureMenu';
import { Table, TableBody, TableHead, Td, Th, Tr } from '@/components/ui/Table';
import type { CorrectableEvent } from '@/components/records/CorrectionDialog';
import type { RosterRow, RosterSort } from '@/components/records/rosterState';
import type { BackendAttendanceLog } from '@/types/attendance';
import { translate as t } from '@/i18n';
import { formatDuration } from '@/utils/date';
import { formatClock, trackDomain } from '@/utils/timeTrack';

interface RosterTableProps {
  rows: RosterRow[];
  now: number;
  isToday: boolean;
  sort: RosterSort;
  onSort: (sort: RosterSort) => void;
  onCorrect: (event: CorrectableEvent) => void;
}

function toEvent(log: BackendAttendanceLog, userName: string): CorrectableEvent {
  return {
    id: log.id,
    user_id: log.user_id ?? '',
    user_name: userName,
    check_type: log.type,
    timestamp: log.event_time,
    status: log.status,
  };
}

function hoursLabel(row: RosterRow): string | null {
  return row.window === undefined
    ? null
    : `${formatClock(row.window.start)}–${formatClock(row.window.end)}`;
}

function StatusCell({ row, isToday }: { row: RosterRow; isToday: boolean }) {
  if (row.state === 'due_later') {
    return (
      <Badge>
        {row.window === undefined
          ? t('Due later')
          : t('Due {{time}}', { time: formatClock(row.window.start) })}
      </Badge>
    );
  }
  if (row.state === 'missing') {
    return row.isOver ? (
      <AttendanceStatusBadge status="absent" />
    ) : (
      <Badge variant="danger" dot>
        {t('Not checked in')}
      </Badge>
    );
  }
  const lateBy =
    row.state === 'late' && row.window !== undefined && row.checkIn !== null
      ? row.checkIn - row.window.start
      : 0;
  const leftEarly = row.person.check_out?.status === 'early_departure';
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <AttendanceStatusBadge status={row.person.status} />
      {lateBy > 0 && (
        <span className="text-gray-500">{t('by {{duration}}', { duration: formatDuration(lateBy) })}</span>
      )}
      {leftEarly && <AttendanceStatusBadge status="early_departure" />}
      {row.checkIn !== null && row.checkOut === null && !isToday && row.isOver && (
        <span className="text-gray-500">{t('No check-out')}</span>
      )}
    </span>
  );
}

function trackLabel(row: RosterRow): string {
  const parts = [row.person.user_name];
  const hours = hoursLabel(row);
  parts.push(hours === null ? t('not_scheduled') : `${t('Shift hours')} ${hours}`);
  if (row.checkIn !== null) parts.push(`${t('Check In')} ${formatClock(row.checkIn)}`);
  if (row.checkOut !== null) parts.push(`${t('Check Out')} ${formatClock(row.checkOut)}`);
  return parts.join(', ');
}

export function RosterTable({ rows, now, isToday, sort, onSort, onCorrect }: RosterTableProps) {
  const domain = trackDomain(rows.flatMap((row) => row.window ?? []));
  const nowMark = isToday ? now : undefined;

  const sortable = (key: RosterSort, label: ReactNode, className = '') => (
    <Th
      aria-sort={sort === key ? 'ascending' : undefined}
      className={className}
      align={key === 'check_in' ? 'right' : 'left'}
    >
      <button
        type="button"
        onClick={() => onSort(key)}
        className={`-mx-1.5 -my-1 inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium hover:text-gray-900 ${
          sort === key ? 'text-gray-900' : ''
        }`}
      >
        {label}
        <ChevronDownIcon
          className={`h-4 w-4 ${sort === key ? '' : 'text-gray-400'}`}
          aria-hidden="true"
        />
      </button>
    </Th>
  );

  return (
    <Table label={t('Day roster')}>
      <TableHead>
        {sortable('name', t('Name'))}
        {sortable('status', t('Status'))}
        <Th>{t('Unit')}</Th>
        {sortable('shift', t('Shift'))}
        <Th className="relative w-2/5 min-w-80">
          <span className="sr-only">{t('Shift hours and recorded hours')}</span>
          <TimeAxis domain={domain} now={nowMark} />
        </Th>
        {sortable('check_in', t('In'))}
        <Th align="right">{t('Out')}</Th>
        <Th align="right">{t('Hours worked')}</Th>
        <Th className="relative">
          <span className="sr-only">{t('Actions')}</span>
        </Th>
      </TableHead>
      <TableBody>
        {rows.map((row) => {
          const { person, checkIn, checkOut } = row;
          const worked = checkIn !== null && checkOut !== null ? checkOut - checkIn : null;
          const end = checkOut ?? (isToday && checkIn !== null && now > checkIn ? now : null);
          const tone =
            row.state === 'late' ? 'late' : row.state === 'on_time' ? 'on_time' : 'neutral';
          const events = [person.check_in, person.check_out].filter((log) => log !== null);
          return (
            <Tr key={person.user_id}>
              <Td className="min-w-44 font-medium text-gray-900">{person.user_name}</Td>
              <Td>
                <StatusCell row={row} isToday={isToday} />
              </Td>
              <Td className="whitespace-nowrap">{person.unit_name ?? t('Unassigned')}</Td>
              <Td className="whitespace-nowrap">{person.shift_name ?? t('No shift')}</Td>
              <Td>
                <TimeTrack
                  domain={domain}
                  window={row.window}
                  worked={
                    checkIn !== null && end !== null
                      ? { start: checkIn, end, tone }
                      : undefined
                  }
                  marks={
                    checkIn !== null && end === null
                      ? [
                          {
                            id: person.user_id,
                            minute: checkIn,
                            tone,
                            label: `${t('Check In')} ${formatClock(checkIn)}`,
                          },
                        ]
                      : undefined
                  }
                  now={nowMark}
                  label={trackLabel(row)}
                />
              </Td>
              <Td align="right" className={checkIn === null ? '' : 'font-medium text-gray-900'}>
                {checkIn === null ? '–' : formatClock(checkIn)}
              </Td>
              <Td align="right" className={checkOut === null ? '' : 'font-medium text-gray-900'}>
                {checkOut === null ? '–' : formatClock(checkOut)}
              </Td>
              <Td align="right" className="whitespace-nowrap">
                {worked === null || worked < 0 ? '–' : formatDuration(worked)}
              </Td>
              <Td align="right" className="w-px py-1!">
                {events.length > 0 && (
                  <DisclosureMenu
                    label={t('Actions for {{name}}', { name: person.user_name })}
                    width={232}
                    triggerClassName="inline-flex items-center justify-center text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                    trigger={<EllipsisHorizontalIcon className="h-5 w-5" aria-hidden="true" />}
                  >
                    {(close) =>
                      events.map((log) => (
                        <button
                          key={log.id}
                          type="button"
                          role="menuitem"
                          className={disclosureMenuItemClass}
                          onClick={() => {
                            close();
                            onCorrect(toEvent(log, person.user_name));
                          }}
                        >
                          {log.type === 'check_in' ? t('Correct check-in') : t('Correct check-out')}
                        </button>
                      ))
                    }
                  </DisclosureMenu>
                )}
              </Td>
            </Tr>
          );
        })}
      </TableBody>
    </Table>
  );
}

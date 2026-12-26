import { ArrowDownLeftIcon, ArrowUpRightIcon } from '@heroicons/react/20/solid';
import type { AttendanceLog } from '@/types/attendance';
import { formatShortDate, formatTime } from '@/utils/date';
import { AttendanceStatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/StateMessage';
import { Table, TableBody, TableHead, Td, Th, Tr } from '@/components/ui/Table';
import { translate as t } from '@/i18n';

interface AttendanceListProps {
  logs: AttendanceLog[];
  emptyMessage?: string;
  showUser?: boolean;
  /** Turn off where the API does not return unit and shift, so rows never claim "Unassigned". */
  showSchedule?: boolean;
  showDevice?: boolean;
  onCorrect?: (log: AttendanceLog) => void;
}

export function AttendanceList({
  logs,
  emptyMessage = t('No attendance records found'),
  showUser = true,
  showSchedule = true,
  showDevice = true,
  onCorrect,
}: AttendanceListProps) {
  if (logs.length === 0) {
    return <EmptyState title={emptyMessage} />;
  }

  return (
    <Table label={t('Attendance records table')}>
      <TableHead>
        <Th>{t('Time')}</Th>
        {showUser && <Th>{t('User')}</Th>}
        <Th>{t('Type')}</Th>
        <Th>{t('Status')}</Th>
        {showSchedule && <Th>{t('Unit / Shift')}</Th>}
        {showDevice && <Th>{t('Device')}</Th>}
        <Th align="right">{t('Confidence')}</Th>
        {onCorrect && <Th align="right">{t('Actions')}</Th>}
      </TableHead>
      <TableBody>
        {logs.map((log) => {
          const isCheckIn = log.check_type === 'check_in';
          const TypeIcon = isCheckIn ? ArrowDownLeftIcon : ArrowUpRightIcon;
          return (
            <Tr key={log.id}>
              <Td className="whitespace-nowrap">
                <span className="font-medium text-gray-900">{formatTime(log.timestamp)}</span>
                <span className="ml-2 text-gray-500">{formatShortDate(log.timestamp)}</span>
              </Td>
              {showUser && (
                <Td className="min-w-40 font-medium text-gray-900">{log.user_name || t('Unknown')}</Td>
              )}
              <Td className="whitespace-nowrap">
                <span className="flex items-center gap-1.5">
                  <TypeIcon className="h-4 w-4 text-gray-500" aria-hidden="true" />
                  {isCheckIn ? t('Check In') : t('Check Out')}
                </span>
              </Td>
              <Td className="whitespace-nowrap">
                <AttendanceStatusBadge status={log.status} />
                {log.source === 'manual' && (
                  <span className="ml-2 text-gray-500" title={log.correction_reason ?? undefined}>
                    {t('Corrected')}
                  </span>
                )}
              </Td>
              {showSchedule && (
                <Td className="min-w-40">
                  {log.unit_name || t('Unassigned')}
                  <span className="block text-gray-500">{log.shift_name || t('No shift')}</span>
                </Td>
              )}
              {showDevice && <Td className="min-w-36">{log.device_name || '–'}</Td>}
              <Td align="right">
                {log.source === 'face' ? `${Math.round(log.confidence * 100)}%` : '–'}
              </Td>
              {onCorrect && (
                <Td align="right">
                  <Button type="button" size="sm" variant="ghost" onClick={() => onCorrect(log)}>
                    {t('Correct')}
                  </Button>
                </Td>
              )}
            </Tr>
          );
        })}
      </TableBody>
    </Table>
  );
}

export default AttendanceList;

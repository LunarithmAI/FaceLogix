import { useState } from 'react';
import { Link } from 'react-router';
import { formatShare } from '@/components/records/format';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { Table, TableBody, TableHead, Td, Th, Tr } from '@/components/ui/Table';
import type { ReportDailySummary } from '@/types/attendance';
import { translate as t } from '@/i18n';
import { formatDate } from '@/utils/date';

const PAGE_SIZE = 14;

export function DailyReport({ days }: { days: ReportDailySummary[] }) {
  const [requestedPage, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(days.length / PAGE_SIZE));
  const page = Math.min(requestedPage, pages);
  const rows = [...days].reverse().slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <h2 className="font-semibold">{t('By day')}</h2>
        <p className="text-sm text-gray-500">{t('Newest first. Open a day to see its roster.')}</p>
      </div>
      <Table label={t('Attendance by day')}>
        <TableHead>
          <Th>{t('Date')}</Th>
          <Th align="right">{t('Rate')}</Th>
          <Th align="right">{t('Scheduled')}</Th>
          <Th align="right">{t('In')}</Th>
          <Th align="right">{t('Out')}</Th>
          <Th align="right">{t('On time')}</Th>
          <Th align="right">{t('Late')}</Th>
          <Th align="right">{t('Absent')}</Th>
        </TableHead>
        <TableBody>
          {rows.map((day) => (
            <Tr key={day.date}>
              <Td className="whitespace-nowrap font-medium">
                <Link
                  to={`/admin/attendance?date=${day.date}`}
                  className="text-gray-900 hover:text-primary-700 hover:underline"
                >
                  {formatDate(day.date, 'EEE, PP')}
                </Link>
              </Td>
              {day.total_users === 0 ? (
                <Td colSpan={7} align="right" className="text-gray-500">
                  {t('No one scheduled')}
                </Td>
              ) : (
                <>
                  <Td align="right" className="font-semibold text-gray-900">
                    {formatShare(day.check_ins, day.total_users)}
                  </Td>
                  <Td align="right">{day.total_users}</Td>
                  <Td align="right">{day.check_ins}</Td>
                  <Td align="right">{day.check_outs}</Td>
                  <Td align="right">{day.on_time}</Td>
                  <Td align="right">{day.late}</Td>
                  <Td align="right">{day.absent}</Td>
                </>
              )}
            </Tr>
          ))}
        </TableBody>
      </Table>
      <Pagination
        page={page}
        pages={pages}
        total={days.length}
        itemLabel={t('days')}
        onPageChange={setPage}
      />
    </Card>
  );
}

import { formatNumber } from '@/components/records/format';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/StateMessage';
import { Table, TableBody, TableHead, Td, Th, Tr } from '@/components/ui/Table';
import type { UnitAttendanceSummary } from '@/types/attendance';
import { translate as t } from '@/i18n';

function rateOf(summary: UnitAttendanceSummary): number | null {
  return summary.scheduled_person_days > 0 ? summary.attendance_rate : null;
}

export function UnitReport({ units }: { units: UnitAttendanceSummary[] }) {
  const ranked = [...units].sort(
    (a, b) => (rateOf(a) ?? Number.POSITIVE_INFINITY) - (rateOf(b) ?? Number.POSITIVE_INFINITY)
  );
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <h2 className="font-semibold">{t('By unit')}</h2>
        <p className="text-sm text-gray-500">{t('Lowest attendance first')}</p>
      </div>
      {ranked.length === 0 ? (
        <EmptyState
          title={t('No unit data available')}
          description={t('No unit had scheduled people or check-ins in this period.')}
        />
      ) : (
        <Table label={t('Attendance by unit')}>
          <TableHead>
            <Th>{t('Unit')}</Th>
            <Th className="w-1/2 min-w-40">{t('Attendance rate')}</Th>
            <Th align="right">{t('Scheduled')}</Th>
            <Th align="right">{t('Present')}</Th>
            <Th align="right">{t('Late')}</Th>
            <Th align="right">{t('Absent')}</Th>
          </TableHead>
          <TableBody>
            {ranked.map((summary) => {
              const rate = rateOf(summary);
              const extra = summary.present_person_days - summary.scheduled_person_days;
              return (
                <Tr key={summary.unit.id}>
                  <Td className="whitespace-nowrap font-medium text-gray-900">{summary.unit.name}</Td>
                  <Td>
                    <div className="flex items-center gap-3">
                      <div
                        className="h-2 flex-1 overflow-hidden rounded-full bg-primary-100"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-primary-600"
                          style={{ width: `${Math.min(100, rate ?? 0)}%` }}
                        />
                      </div>
                      <span className="w-11 text-right font-semibold text-gray-900">
                        {rate === null ? '–' : `${Math.round(rate)}%`}
                      </span>
                    </div>
                    {extra > 0 && (
                      <p className="mt-1 text-gray-500">
                        {t('{{count}} more attended than scheduled', { count: extra })}
                      </p>
                    )}
                  </Td>
                  <Td align="right">{formatNumber(summary.scheduled_person_days)}</Td>
                  <Td align="right">{formatNumber(summary.present_person_days)}</Td>
                  <Td align="right">{formatNumber(summary.late)}</Td>
                  <Td align="right">{formatNumber(summary.absent_person_days)}</Td>
                </Tr>
              );
            })}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}

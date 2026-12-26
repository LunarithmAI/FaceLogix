import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/ui/Loading';
import { EmptyState } from '@/components/ui/StateMessage';
import { reportsApi } from '@/services/reports';
import { translate as t } from '@/i18n';
import { formatDate, formatDisplayDate } from '@/utils/date';

export function WeekPanel() {
  const { data, isPending, error } = useQuery({
    queryKey: ['reports', 'weekly-trend'],
    queryFn: ({ signal }) => reportsApi.getWeeklyTrend(signal),
  });
  const peak = Math.max(1, ...(data ?? []).map((day) => day.check_ins));

  return (
    <Card padding="none">
      <h2 className="border-b border-border px-5 py-4 font-semibold">
        {t('Check-ins, last 7 days')}
      </h2>
      {error !== null ? (
        <EmptyState title={t('Weekly trend unavailable')} />
      ) : isPending ? (
        <Loading className="py-16" />
      ) : (
        <ol className="flex gap-2 px-5 pb-4 pt-5">
          {data.map((day, index) => (
            <li
              key={day.date}
              className="flex flex-1 flex-col items-center text-sm"
              title={`${formatDisplayDate(day.date)}: ${day.check_ins}`}
            >
              <div className="flex h-44 w-full flex-col items-center justify-end">
                <span className="mb-1.5 font-medium tabular-nums">{day.check_ins}</span>
                <div
                  className={`w-full max-w-9 rounded-t ${
                    index === data.length - 1 ? 'bg-primary-600' : 'bg-primary-200'
                  }`}
                  style={{ height: `${Math.max(1, (day.check_ins / peak) * 82)}%` }}
                />
              </div>
              <span className="w-full border-t border-border pt-2 text-center text-gray-500">
                {formatDate(day.date, 'EEEEEE')}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

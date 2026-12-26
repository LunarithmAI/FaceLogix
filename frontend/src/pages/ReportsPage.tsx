import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { differenceInCalendarDays, endOfMonth, parseISO, startOfMonth, subMonths } from 'date-fns';
import { useSearchParams } from 'react-router';
import { AttendanceChart } from '@/components/records/AttendanceChart';
import { DailyReport } from '@/components/records/DailyReport';
import { DateField } from '@/components/records/DateField';
import { ExportButton } from '@/components/records/ExportButton';
import { UnitReport } from '@/components/records/UnitReport';
import { formatNumber, formatShare, isApiDate, shiftDay } from '@/components/records/format';
import { loadDailySummaries, loadUnitSummaries } from '@/components/records/reportQueries';
import { sumDays, toColumns } from '@/components/records/reportData';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/ui/Loading';
import { MetricStrip } from '@/components/ui/Metric';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/StateMessage';
import { formatApiDate, formatDisplayDate } from '@/utils/date';
import { queryKeys } from '@/lib/queryClient';
import { translate as t } from '@/i18n';

/** The API refuses longer ranges. */
const MAX_REPORT_DAYS = 366;

const legend = [
  { label: 'On time', color: 'bg-green-600' },
  { label: 'Late', color: 'bg-yellow-500' },
  { label: 'Absent', color: 'bg-gray-200' },
];

export function ReportsPage() {
  const [params, setParams] = useSearchParams();
  const now = new Date();
  const today = formatApiDate(now);
  const lastMonth = subMonths(now, 1);
  const presets = [
    { label: '7 days', from: shiftDay(today, -6), to: today },
    { label: '30 days', from: shiftDay(today, -29), to: today },
    { label: '90 days', from: shiftDay(today, -89), to: today },
    { label: 'This month', from: formatApiDate(startOfMonth(now)), to: today },
    {
      label: 'Last month',
      from: formatApiDate(startOfMonth(lastMonth)),
      to: formatApiDate(endOfMonth(lastMonth)),
    },
  ];

  const fromParam = params.get('from');
  const toParam = params.get('to');
  const range = {
    from_date: isApiDate(fromParam) ? fromParam : presets[1].from,
    to_date: isApiDate(toParam) ? toParam : today,
  };
  const setRange = (from: string, to: string) => setParams({ from, to }, { replace: true });

  const span = differenceInCalendarDays(parseISO(range.to_date), parseISO(range.from_date)) + 1;
  const rangeError =
    span < 1
      ? t('Choose a date on or after the start date')
      : span > MAX_REPORT_DAYS
        ? t('Choose a period of {{count}} days or less', { count: MAX_REPORT_DAYS })
        : undefined;

  // The daily figures come first; the unit summary follows without holding them back.
  const dailyQuery = useQuery({
    queryKey: queryKeys.reports({ ...range, by: 'day' }),
    queryFn: ({ signal }) => loadDailySummaries(range.from_date, range.to_date, signal),
    placeholderData: keepPreviousData,
    enabled: rangeError === undefined,
  });
  const unitQuery = useQuery({
    queryKey: queryKeys.reports({ ...range, by: 'unit' }),
    queryFn: ({ signal }) => loadUnitSummaries(range.from_date, range.to_date, signal),
    placeholderData: keepPreviousData,
    enabled: rangeError === undefined && dailyQuery.isSuccess && !dailyQuery.isPlaceholderData,
  });

  const days = dailyQuery.data ?? [];
  const totals = sumDays(days);
  const { columns, isWeekly } = toColumns(days);
  const absentToday = days.find((day) => day.date === today)?.absent ?? 0;
  const dim = (isStale: boolean) => (isStale ? 'opacity-50 transition-opacity delay-150' : '');

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('Reports')}
        description={`${formatDisplayDate(range.from_date)} – ${formatDisplayDate(range.to_date)}`}
        actions={
          <ExportButton
            fromDate={range.from_date}
            toDate={range.to_date}
            filePrefix="attendance_report"
            variant="primary"
            disabled={rangeError !== undefined}
          />
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        <div
          role="group"
          aria-label={t('Period')}
          className="flex flex-wrap gap-1 rounded-lg border border-border bg-surface p-1"
        >
          {presets.map((preset) => {
            const isSelected = preset.from === range.from_date && preset.to === range.to_date;
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setRange(preset.from, preset.to)}
                className={`min-h-7.5 whitespace-nowrap rounded-md px-3 text-sm font-medium pointer-coarse:min-h-11 ${
                  isSelected
                    ? 'bg-primary-50 text-primary-800'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                {t(preset.label)}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-3 lg:w-96">
          <DateField
            aria-label={t('Start Date')}
            value={range.from_date}
            onCommit={(from) => setRange(from, range.to_date)}
          />
          <DateField
            aria-label={t('End Date')}
            value={range.to_date}
            onCommit={(to) => setRange(range.from_date, to)}
            error={rangeError}
          />
        </div>
      </div>

      {rangeError !== undefined ? (
        <Card>
          <EmptyState title={rangeError} />
        </Card>
      ) : dailyQuery.error !== null ? (
        <Card>
          <ErrorState
            message={t(dailyQuery.error.message)}
            onRetry={() => void dailyQuery.refetch()}
          />
        </Card>
      ) : dailyQuery.data === undefined ? (
        <Loading className="py-24" text={t('Loading reports...')} />
      ) : totals.scheduled === 0 ? (
        <Card>
          <EmptyState
            title={t('No one was scheduled in this period')}
            description={t('Reports count shifts assigned to people and units. Choose another period.')}
          />
        </Card>
      ) : (
        <div
          aria-busy={dailyQuery.isPlaceholderData}
          className={`space-y-5 ${dim(dailyQuery.isPlaceholderData)}`}
        >
          <MetricStrip
            className="max-lg:[&>:last-child]:col-span-2"
            items={[
              {
                label: t('Attendance rate'),
                value: formatShare(totals.checkIns, totals.scheduled),
                hint: t('{{part}} of {{whole}} scheduled shifts', {
                  part: formatNumber(totals.checkIns),
                  whole: formatNumber(totals.scheduled),
                }),
              },
              {
                label: t('On time'),
                value: formatShare(totals.onTime, totals.checkIns),
                hint: t('{{part}} of {{whole}} check-ins', {
                  part: formatNumber(totals.onTime),
                  whole: formatNumber(totals.checkIns),
                }),
              },
              {
                label: t('Late Arrivals'),
                value: formatNumber(totals.late),
                hint: t('{{share}} of check-ins', {
                  share: formatShare(totals.late, totals.checkIns),
                }),
              },
              {
                label: t('Absences'),
                value: formatNumber(totals.absent),
                hint:
                  absentToday > 0
                    ? t('Includes {{count}} not checked in yet today', { count: absentToday })
                    : t('{{share}} of scheduled shifts', {
                        share: formatShare(totals.absent, totals.scheduled),
                      }),
              },
              {
                label: t('Check-Outs'),
                value: formatNumber(totals.checkOuts),
                hint: t('{{count}} check-ins without one', {
                  count: Math.max(0, totals.checkIns - totals.checkOuts),
                }),
              },
            ]}
          />

          <Card padding="none">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-border px-5 py-4">
              <h2 className="font-semibold">
                {isWeekly ? t('Shifts attended per week') : t('Shifts attended per day')}
              </h2>
              <ul className="flex flex-wrap gap-x-4 text-sm text-gray-600">
                {legend.map((item) => (
                  <li key={item.label} className="flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-sm ${item.color}`} aria-hidden="true" />
                    {t(item.label)}
                  </li>
                ))}
              </ul>
            </div>
            <AttendanceChart columns={columns} isWeekly={isWeekly} today={today} />
          </Card>

          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
            <DailyReport days={days} />
            {unitQuery.error !== null ? (
              <Card>
                <ErrorState
                  message={t(unitQuery.error.message)}
                  onRetry={() => void unitQuery.refetch()}
                />
              </Card>
            ) : unitQuery.data === undefined ? (
              <Card>
                <Loading className="py-16" text={t('Loading units...')} />
              </Card>
            ) : (
              <div className={dim(unitQuery.isPlaceholderData)}>
                <UnitReport units={unitQuery.data} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportsPage;

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AttendanceList } from '@/components/attendance/AttendanceList';
import type { CorrectableEvent } from '@/components/records/CorrectionDialog';
import { DateField } from '@/components/records/DateField';
import { ScopeFilters } from '@/components/records/ScopeFilters';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/ui/Loading';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { EmptyState, ErrorState } from '@/components/ui/StateMessage';
import { reportsApi } from '@/services/reports';
import type { CheckType } from '@/types/attendance';
import { queryKeys } from '@/lib/queryClient';
import { translate as t } from '@/i18n';

const PAGE_SIZE = 20;

const statusOptions = [
  { value: 'on_time', label: 'On time' },
  { value: 'late', label: 'Late' },
  { value: 'early_departure', label: 'Early departure' },
  { value: 'unscheduled', label: 'Unscheduled' },
  { value: 'unknown_user', label: 'Face not recognized' },
  { value: 'ambiguous_face', label: 'Matched several people' },
];

export interface EventLogFilters {
  from: string;
  to: string;
  type: CheckType | '';
  status: string;
  unitId: string;
  shiftId: string;
  page: number;
}

interface EventLogViewProps {
  filters: EventLogFilters;
  onChange: (changes: Record<string, string>) => void;
  onCorrect: (event: CorrectableEvent) => void;
}

export function EventLogView({ filters, onChange, onCorrect }: EventLogViewProps) {
  const isRangeValid = filters.from <= filters.to;
  const params = {
    from_date: filters.from,
    to_date: filters.to,
    type: filters.type || undefined,
    status: filters.status || undefined,
    unit_id: filters.unitId || undefined,
    shift_id: filters.shiftId || undefined,
    page: filters.page,
    page_size: PAGE_SIZE,
  };
  const logsQuery = useQuery({
    queryKey: queryKeys.attendance(params),
    queryFn: ({ signal }) => reportsApi.getAttendanceLogs(params, signal),
    placeholderData: keepPreviousData,
    enabled: isRangeValid,
  });
  const logs = logsQuery.data;
  const isScoped =
    filters.type !== '' ||
    filters.status !== '' ||
    filters.unitId !== '' ||
    filters.shiftId !== '';
  const clearFilters = () => onChange({ type: '', status: '', unit: '', shift: '' });

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <DateField
            label={t('From')}
            value={filters.from}
            onCommit={(from) => onChange({ from })}
          />
          <DateField
            label={t('To')}
            value={filters.to}
            onCommit={(to) => onChange({ to })}
            error={isRangeValid ? undefined : t('Choose a date on or after the start date')}
          />
          <Select
            label={t('Type')}
            value={filters.type}
            onChange={(event) => onChange({ type: event.target.value })}
          >
            <option value="">{t('All types')}</option>
            <option value="check_in">{t('Check In')}</option>
            <option value="check_out">{t('Check Out')}</option>
          </Select>
          <Select
            label={t('Status')}
            value={filters.status}
            onChange={(event) => onChange({ status: event.target.value })}
          >
            <option value="">{t('All statuses')}</option>
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </Select>
          <ScopeFilters
            labelled
            unitId={filters.unitId}
            shiftId={filters.shiftId}
            onUnitChange={(unit) => onChange({ unit })}
            onShiftChange={(shift) => onChange({ shift })}
          />
        </div>
        {isScoped && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm text-gray-500">
            <p>{t('The CSV export covers every event in these dates, whatever the other filters.')}</p>
            <Button type="button" variant="ghost" size="sm" className="-mr-3" onClick={clearFilters}>
              {t('Clear filters')}
            </Button>
          </div>
        )}
      </div>

      {!isRangeValid ? (
        <EmptyState title={t('Choose a date on or after the start date')} />
      ) : logsQuery.error !== null ? (
        <ErrorState
          message={t(logsQuery.error.message)}
          onRetry={() => void logsQuery.refetch()}
        />
      ) : logs === undefined ? (
        <Loading className="py-24" text={t('Loading attendance logs...')} />
      ) : logs.items.length === 0 ? (
        <EmptyState
          title={t('No attendance records found for the selected period')}
          description={isScoped ? undefined : t('Try a wider date range.')}
          action={
            isScoped ? (
              <Button type="button" variant="secondary" onClick={clearFilters}>
                {t('Clear filters')}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div
          aria-busy={logsQuery.isPlaceholderData}
          className={logsQuery.isPlaceholderData ? 'opacity-50 transition-opacity delay-150' : ''}
        >
          <AttendanceList logs={logs.items} onCorrect={onCorrect} />
          <Pagination
            page={logs.page}
            pages={logs.pages}
            total={logs.total}
            itemLabel={t('records')}
            onPageChange={(page) => onChange({ page: String(page) })}
          />
        </div>
      )}
    </Card>
  );
}

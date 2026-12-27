import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/20/solid';
import type { CorrectableEvent } from '@/components/records/CorrectionDialog';
import { DateField } from '@/components/records/DateField';
import { RosterTable } from '@/components/records/RosterTable';
import { ScopeFilters } from '@/components/records/ScopeFilters';
import { shiftDay } from '@/components/records/format';
import {
  rosterStates,
  sortRoster,
  toRosterRow,
  type RosterSort,
  type RosterState,
} from '@/components/records/rosterState';
import { useMinuteClock } from '@/components/records/useMinuteClock';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/ui/Loading';
import { EmptyState, ErrorState } from '@/components/ui/StateMessage';
import { reportsApi } from '@/services/reports';
import { shiftsApi } from '@/services/shifts';
import { translate as t } from '@/i18n';
import { formatApiDate, formatDate } from '@/utils/date';
import { minutesOnDay } from '@/utils/timeTrack';

const REFRESH_INTERVAL = 60_000;

const stateLabels: Record<RosterState, { label: string; color: string }> = {
  missing: { label: 'Not checked in', color: 'bg-red-600' },
  late: { label: 'Late', color: 'bg-yellow-500' },
  due_later: { label: 'Due later', color: 'bg-gray-300' },
  on_time: { label: 'On time', color: 'bg-green-600' },
  other: { label: 'Not scheduled', color: 'bg-gray-400' },
};

interface RosterViewProps {
  day: string;
  unitId: string;
  shiftId: string;
  onChange: (changes: Record<string, string>) => void;
  onShowUnmatched: (status: 'unknown_user' | 'ambiguous_face') => void;
  onCorrect: (event: CorrectableEvent) => void;
}

export function RosterView({
  day,
  unitId,
  shiftId,
  onChange,
  onShowUnmatched,
  onCorrect,
}: RosterViewProps) {
  const [search, setSearch] = useState('');
  const [state, setState] = useState<RosterState | null>(null);
  const [sort, setSort] = useState<RosterSort>('status');
  const clock = useMinuteClock();
  const today = formatApiDate(clock);
  const isToday = day === today;
  const now = minutesOnDay(clock, day);
  // An overnight shift from yesterday is still running this morning.
  const isLive = isToday || (now >= 0 && now < 36 * 60);

  const rosterQuery = useQuery({
    queryKey: ['attendance', 'daily', day, unitId, shiftId],
    queryFn: ({ signal }) =>
      reportsApi.getDailyAttendance(day, unitId || undefined, shiftId || undefined, signal),
    refetchInterval: isLive ? REFRESH_INTERVAL : false,
    placeholderData: keepPreviousData,
  });
  const shiftsQuery = useQuery({
    queryKey: ['shifts', { includeInactive: true }],
    queryFn: ({ signal }) => shiftsApi.list(true, signal),
  });

  const error = rosterQuery.error ?? shiftsQuery.error;
  const roster = rosterQuery.data;
  // Rows are measured against the day they were loaded for, not the day being loaded.
  const loadedDay = roster?.date ?? day;
  const loadedNow = Math.floor(minutesOnDay(clock, loadedDay));
  const shiftsById = new Map((shiftsQuery.data ?? []).map((shift) => [shift.id, shift]));
  const rows = (roster?.users ?? []).map((person) =>
    toRosterRow(
      person,
      person.shift_id === null ? undefined : shiftsById.get(person.shift_id),
      loadedDay,
      loadedNow
    )
  );
  const counts = new Map(
    rosterStates.map((key) => [key, rows.filter((row) => row.state === key).length])
  );
  const activeState = state !== null && (counts.get(state) ?? 0) > 0 ? state : null;
  const needle = search.trim().toLocaleLowerCase();
  const visible = sortRoster(
    rows.filter(
      (row) =>
        (activeState === null || row.state === activeState) &&
        (needle === '' || row.person.user_name.toLocaleLowerCase().includes(needle))
    ),
    sort
  );
  const hasFilters = needle !== '' || activeState !== null || unitId !== '' || shiftId !== '';
  const unmatched = [
    {
      status: 'unknown_user' as const,
      count: roster?.unknown_attempts ?? 0,
      label: '{{count}} faces not recognized',
    },
    {
      status: 'ambiguous_face' as const,
      count: roster?.ambiguous_attempts ?? 0,
      label: '{{count}} faces matched several people',
    },
  ].filter((item) => item.count > 0);
  const clearFilters = () => {
    setSearch('');
    setState(null);
    onChange({ unit: '', shift: '' });
  };

  const stateButton = (key: RosterState | null, label: string, count: number, color?: string) => (
    <button
      key={key ?? 'all'}
      type="button"
      aria-pressed={activeState === key}
      onClick={() => setState(key)}
      className={`inline-flex min-h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm pointer-coarse:min-h-11 ${
        activeState === key
          ? 'bg-primary-50 text-primary-800'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
      }`}
    >
      {color !== undefined && (
        <span className={`h-2.5 w-2.5 rounded-sm ${color}`} aria-hidden="true" />
      )}
      {label}
      <span
        className={`font-semibold tabular-nums ${activeState === key ? '' : 'text-gray-900'}`}
      >
        {count}
      </span>
    </button>
  );

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-border px-5 py-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex">
            <Button
              type="button"
              variant="secondary"
              className="rounded-r-none px-2.5"
              aria-label={t('Previous day')}
              onClick={() => onChange({ date: shiftDay(day, -1) })}
            >
              <ChevronLeftIcon className="h-5 w-5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="-ml-px rounded-none"
              disabled={isToday}
              onClick={() => onChange({ date: '' })}
            >
              {t('Today')}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="-ml-px rounded-l-none px-2.5"
              aria-label={t('Next day')}
              onClick={() => onChange({ date: shiftDay(day, 1) })}
            >
              <ChevronRightIcon className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
          <h2 aria-live="polite" className="text-lg font-semibold first-letter:uppercase">
            {formatDate(day, 'EEEE, PP')}
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:w-[46rem]">
          <DateField
            aria-label={t('Date')}
            value={day}
            onCommit={(value) => onChange({ date: value })}
          />
          <ScopeFilters
            unitId={unitId}
            shiftId={shiftId}
            onUnitChange={(unit) => onChange({ unit })}
            onShiftChange={(shift) => onChange({ shift })}
          />
          <Input
            type="search"
            aria-label={t('Search people')}
            placeholder={t('Search people')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      {error !== null ? (
        <ErrorState
          message={t(error.message)}
          onRetry={() => {
            void rosterQuery.refetch();
            void shiftsQuery.refetch();
          }}
        />
      ) : rosterQuery.isPending || shiftsQuery.isPending ? (
        <Loading className="py-24" text={t('Loading roster...')} />
      ) : (
        <div
          aria-busy={rosterQuery.isPlaceholderData}
          className={rosterQuery.isPlaceholderData ? 'opacity-50 transition-opacity delay-150' : ''}
        >
          {rows.length > 0 && (
            <div
              role="group"
              aria-label={t('Filter by status')}
              className="flex flex-wrap items-center gap-1 border-b border-border px-3 py-2"
            >
              {stateButton(null, t('Everyone'), rows.length)}
              {rosterStates
                .filter((key) => (counts.get(key) ?? 0) > 0)
                .map((key) =>
                  stateButton(
                    key,
                    t(stateLabels[key].label),
                    counts.get(key) ?? 0,
                    stateLabels[key].color
                  )
                )}
              {unmatched.map((item) => (
                <Button
                  key={item.status}
                  type="button"
                  variant="ghost"
                  size="sm"
                                    onClick={() => onShowUnmatched(item.status)}
                >
                  {t(item.label, { count: item.count })}
                </Button>
              ))}
            </div>
          )}
          {visible.length > 0 ? (
            <RosterTable
              rows={visible}
              now={loadedNow}
              isToday={loadedDay === today}
              sort={sort}
              onSort={setSort}
              onCorrect={onCorrect}
            />
          ) : hasFilters ? (
            <EmptyState
              title={t('No one matches these filters')}
              action={
                <Button type="button" variant="secondary" onClick={clearFilters}>
                  {t('Clear filters')}
                </Button>
              }
            />
          ) : (
            <EmptyState
              title={t('No users are scheduled for this day')}
              description={t('Rosters come from the shifts assigned to people and units.')}
            />
          )}
        </div>
      )}
    </Card>
  );
}

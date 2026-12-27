import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { DayTrackPanel } from '@/components/dashboard/DayTrackPanel';
import { MissingPanel } from '@/components/dashboard/MissingPanel';
import { PresencePanel } from '@/components/dashboard/PresencePanel';
import { WeekPanel } from '@/components/dashboard/WeekPanel';
import { AttendanceList } from '@/components/attendance/AttendanceList';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/ui/Loading';
import { PageHeader } from '@/components/ui/PageHeader';
import { ErrorState } from '@/components/ui/StateMessage';
import { reportsApi } from '@/services/reports';
import { shiftsApi } from '@/services/shifts';
import { queryKeys } from '@/lib/queryClient';
import { translate as t } from '@/i18n';
import { minutesOnDay, shiftWindow } from '@/utils/timeTrack';
import { formatDisplayDate } from '@/utils/date';

const REFRESH_INTERVAL = 60_000;

export function DashboardPage() {
  const statsQuery = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: ({ signal }) => reportsApi.getDashboardStats(signal),
    refetchInterval: REFRESH_INTERVAL,
  });
  const today = statsQuery.data?.today;
  const rosterQuery = useQuery({
    queryKey: ['attendance', 'daily', today?.date, '', ''],
    queryFn: ({ signal }) =>
      reportsApi.getDailyAttendance(today?.date ?? '', undefined, undefined, signal),
    enabled: today !== undefined && today.total_employees > 0,
    refetchInterval: REFRESH_INTERVAL,
  });
  const shiftsQuery = useQuery({
    queryKey: ['shifts', { includeInactive: true }],
    queryFn: ({ signal }) => shiftsApi.list(true, signal),
    enabled: today !== undefined && today.total_employees > 0,
  });

  if (statsQuery.isPending) {
    return <Loading className="py-24" text={t('Loading dashboard...')} />;
  }

  if (statsQuery.error !== null) {
    return (
      <Card>
        <ErrorState
          message={t(statsQuery.error.message)}
          onRetry={() => void statsQuery.refetch()}
        />
      </Card>
    );
  }

  const stats = statsQuery.data;
  const now = minutesOnDay(new Date(), stats.today.date);
  const shifts = shiftsQuery.data ?? [];
  const roster = rosterQuery.data?.users ?? [];
  const shiftsById = new Map(shifts.map((shift) => [shift.id, shift]));

  // The API counts everyone without a check-in as absent, including people whose shift
  // has not started yet. Operators need those two groups apart.
  const notIn = roster.filter((person) => person.scheduled && person.check_in === null);
  const dueLater = notIn.filter((person) => {
    const shift = person.shift_id === null ? undefined : shiftsById.get(person.shift_id);
    return shift !== undefined && shiftWindow(shift).start + shift.late_grace_minutes > now;
  });
  const missing = notIn.filter((person) => !dueLater.includes(person));
  const rosterReady = rosterQuery.data !== undefined && shiftsQuery.data !== undefined;

  return (
    <div className="space-y-5">
      <PageHeader title={t('Dashboard')} description={formatDisplayDate(stats.today.date)} />

      <PresencePanel stats={stats} dueLater={rosterReady ? dueLater.length : 0} />

      {stats.today.total_employees > 0 && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <DayTrackPanel
              roster={roster}
              shifts={shifts}
              day={stats.today.date}
              now={now}
              isPending={rosterQuery.isPending || shiftsQuery.isPending}
              error={rosterQuery.error ?? shiftsQuery.error}
            />
          </div>
          <MissingPanel
            missing={missing}
            dueLater={dueLater}
            shiftsById={shiftsById}
            isPending={rosterQuery.isPending || shiftsQuery.isPending}
            hasError={rosterQuery.error !== null || shiftsQuery.error !== null}
          />
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
        <Card padding="none" className="overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="font-semibold">{t('Recent Activity')}</h2>
            <Link
              to="/admin/attendance"
              className="text-sm font-medium text-primary-700 hover:underline"
            >
              {t('View all')}
            </Link>
          </div>
          <AttendanceList
            logs={stats.recent_activity}
            emptyMessage={t('No recent activity')}
            showSchedule={false}
          />
        </Card>
        <WeekPanel />
      </div>
    </div>
  );
}

export default DashboardPage;

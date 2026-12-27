import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Card } from '@/components/ui/Card';
import type { DashboardStats } from '@/services/reports';
import { translate as t } from '@/i18n';

interface PresencePanelProps {
  stats: DashboardStats;
  dueLater: number;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-lg font-semibold text-gray-900">{children}</dd>
    </div>
  );
}

export function PresencePanel({ stats, dueLater }: PresencePanelProps) {
  const { today } = stats;
  const missing = Math.max(0, today.absent - dueLater);
  const rate =
    today.total_employees > 0 ? Math.round((today.checked_in / today.total_employees) * 100) : 0;
  const segments = [
    { label: t('On time'), value: today.on_time, color: 'bg-green-600' },
    { label: t('Late'), value: today.late_arrivals, color: 'bg-yellow-500' },
    { label: t('Not checked in'), value: missing, color: 'bg-red-600' },
    { label: t('Due later'), value: dueLater, color: 'bg-gray-300' },
  ];

  return (
    <Card padding="none" className="grid lg:grid-cols-[minmax(0,1fr)_auto]">
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
          <p className="text-6xl font-semibold leading-none tracking-tighter tabular-nums 2xl:text-7xl">
            {today.checked_in}
          </p>
          <p className="pb-1 text-gray-500">
            {t('of {{count}} scheduled people have checked in', { count: today.total_employees })}
          </p>
          <p className="pb-1 text-lg font-semibold tabular-nums sm:ml-auto">{`${rate}%`}</p>
        </div>
        <div className="mt-5 flex h-3 gap-0.5 overflow-hidden rounded-md bg-gray-100" aria-hidden="true">
          {segments
            .filter((segment) => segment.value > 0)
            .map((segment) => (
              <div
                key={segment.label}
                className={segment.color}
                style={{ flexGrow: segment.value, flexBasis: 0 }}
              />
            ))}
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600">
          {segments.map((segment) => (
            <li key={segment.label} className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-sm ${segment.color}`} aria-hidden="true" />
              {segment.label}
              <span className="font-semibold tabular-nums text-gray-900">{segment.value}</span>
            </li>
          ))}
        </ul>
      </div>
      <dl className="grid grid-cols-2 content-center gap-x-12 gap-y-5 border-t border-border p-5 sm:p-6 lg:border-l lg:border-t-0 xl:px-10">
        <Fact label={t('Avg Check-in Time')}>{today.average_check_in_time ?? '–'}</Fact>
        <Fact label={t('Avg Check-out Time')}>{today.average_check_out_time ?? '–'}</Fact>
        <Fact label={t('Active Devices')}>{stats.active_devices}</Fact>
        <Fact label={t('Pending Face Enrollments')}>
          {stats.pending_enrollments > 0 ? (
            <Link to="/admin/users?view=not-enrolled" className="text-primary-700 hover:underline">
              {stats.pending_enrollments}
            </Link>
          ) : (
            stats.pending_enrollments
          )}
        </Fact>
      </dl>
    </Card>
  );
}

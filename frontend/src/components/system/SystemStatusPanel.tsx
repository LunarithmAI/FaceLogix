import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusDot } from '@/components/system/StatusDot';
import type { StatusTone } from '@/components/system/StatusDot';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/ui/Loading';
import { ErrorState } from '@/components/ui/StateMessage';
import { queryKeys } from '@/lib/queryClient';
import { settingsApi } from '@/services/settings';
import type { SystemInfo } from '@/services/settings';
import { translate as t } from '@/i18n';
import { formatDuration, formatTime } from '@/utils/date';

const FACE_SERVICE: Record<
  SystemInfo['face_service_status'],
  { label: string; tone: StatusTone; meaning: string }
> = {
  online: {
    label: 'Online',
    tone: 'success',
    meaning: 'Kiosks can recognize people and new faces can be enrolled.',
  },
  offline: {
    label: 'Offline',
    tone: 'danger',
    meaning:
      'Kiosks cannot recognize anyone and faces cannot be enrolled until it is running again.',
  },
  unknown: {
    label: 'Unknown',
    tone: 'neutral',
    meaning: 'Its status could not be determined.',
  },
};

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-right font-medium text-gray-900">{children}</dd>
    </div>
  );
}

export function SystemStatusPanel({ canTest }: { canTest: boolean }) {
  const queryClient = useQueryClient();
  const systemQuery = useQuery({
    queryKey: queryKeys.system,
    queryFn: ({ signal }) => settingsApi.getSystemInfo(signal),
  });
  const testMutation = useMutation({
    mutationFn: settingsApi.testFaceService,
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.system }),
  });
  const info = systemQuery.data;
  // The query can resolve without the field on an unexpected payload; fall back to unknown.
  const face = info === undefined ? null : (FACE_SERVICE[info.face_service_status] ?? FACE_SERVICE.unknown);

  return (
    <Card padding="none">
      <h2 className="border-b border-border px-5 py-4 font-semibold">{t('System status')}</h2>
      {systemQuery.isPending ? (
        <Loading className="py-16" text={t('Checking services...')} />
      ) : info === undefined || face === null ? (
        <ErrorState
          message={t(systemQuery.error?.message ?? 'System info not available')}
          onRetry={() => void systemQuery.refetch()}
        />
      ) : (
        <>
          <div className="border-b border-border p-5">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-medium">{t('Face service')}</h3>
              <span className="text-sm">
                <StatusDot tone={face.tone}>{t(face.label)}</StatusDot>
              </span>
            </div>
            <p className="mt-1.5 text-sm text-gray-600">{t(face.meaning)}</p>
            {canTest && (
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => testMutation.mutate()}
                  isLoading={testMutation.isPending}
                  loadingText={t('Testing')}
                >
                  {t('Test connection')}
                </Button>
                <p role="status" className="text-sm text-gray-600">
                  {testMutation.isSuccess
                    ? t('Answered in {{latency}} ms', {
                        latency: Math.round(testMutation.data.latency_ms),
                      })
                    : testMutation.isError
                      ? t('No answer at {{time}}', {
                          time: formatTime(new Date(testMutation.submittedAt).toISOString()),
                        })
                      : ''}
                </p>
              </div>
            )}
          </div>
          <dl className="divide-y divide-gray-100 px-5 py-2 text-sm">
            <Fact label={t('Database')}>
              <StatusDot tone={info.database_status === 'connected' ? 'success' : 'danger'}>
                {info.database_status === 'connected' ? t('Connected') : t('Disconnected')}
              </StatusDot>
            </Fact>
            <Fact label={t('Server uptime')}>
              {formatDuration(Math.max(0, Math.round(info.uptime_hours * 60)))}
            </Fact>
            <Fact label={t('Version')}>{info.version}</Fact>
            <Fact label={t('Environment')}>{info.environment}</Fact>
            <Fact label={t('Users')}>{info.total_users}</Fact>
            <Fact label={t('Devices')}>{info.total_devices}</Fact>
          </dl>
        </>
      )}
    </Card>
  );
}

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/ui/Loading';
import { EmptyState } from '@/components/ui/StateMessage';
import { unitsApi } from '@/services/units';
import type { Unit } from '@/types/unit';
import type { User } from '@/types/user';
import { translate as t } from '@/i18n';
import { formatShiftHours } from '@/utils/timeTrack';
import { peopleCount, shiftMix } from './people';

interface UnitPanelProps {
  unit: Unit;
  canEdit: boolean;
  people: User[];
  managers: User[];
  peopleState: 'pending' | 'error' | 'ready';
  onEdit: () => void;
}

function archiveBlocker(people: number, managers: number): string | null {
  if (people > 0 && managers > 0) {
    return t('To archive this unit, first move its people and remove it from its managers.');
  }
  if (people > 0) return t('To archive this unit, first move its people to another unit.');
  if (managers > 0) return t('To archive this unit, first remove it from its managers.');
  return null;
}

export function UnitPanel({
  unit,
  canEdit,
  people,
  managers,
  peopleState,
  onEdit,
}: UnitPanelProps) {
  const queryClient = useQueryClient();
  const archiveMutation = useMutation({
    mutationFn: (isActive: boolean) => unitsApi.update(unit.id, { is_active: isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['units'] }),
  });
  const blocker = unit.is_active ? archiveBlocker(people.length, managers.length) : null;

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="break-words text-lg font-semibold">{unit.name}</h2>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-500">
              {t(unit.kind === 'department' ? 'Department' : 'Class')}
              {!unit.is_active && (
                <Badge dot size="sm">
                  {t('Archived')}
                </Badge>
              )}
            </p>
          </div>
          {canEdit && (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={blocker !== null}
                aria-describedby={blocker === null ? undefined : 'archive-blocker'}
                isLoading={archiveMutation.isPending}
                loadingText={t('Saving...')}
                onClick={() => archiveMutation.mutate(!unit.is_active)}
              >
                {unit.is_active ? t('Archive') : t('Restore')}
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={onEdit}>
                {t('Edit')}
              </Button>
            </div>
          )}
        </div>
        {canEdit && blocker !== null && (
          <p id="archive-blocker" className="mt-3 text-sm text-gray-500">
            {blocker}
          </p>
        )}
        {archiveMutation.error !== null && (
          <Alert className="mt-3">{t(archiveMutation.error.message)}</Alert>
        )}
      </div>

      {canEdit && peopleState === 'ready' && (
        <dl className="border-b border-border px-5 py-3 text-sm">
          <dt className="text-gray-500">{t('Managed by')}</dt>
          <dd className="mt-0.5 text-gray-900">
            {managers.length === 0
              ? t('Administrators only')
              : managers.map((manager) => manager.name).join(', ')}
          </dd>
        </dl>
      )}

      {peopleState === 'pending' ? (
        <Loading className="py-16" text={t('Loading people...')} />
      ) : peopleState === 'error' ? (
        <EmptyState title={t('People could not be loaded')} />
      ) : people.length === 0 ? (
        <EmptyState
          title={t('Nobody is in this unit today')}
          description={
            canEdit && unit.is_active ? t('Assign people to it from their user record.') : undefined
          }
        />
      ) : (
        <div
          role="region"
          aria-label={t('People in {{unit}}', { unit: unit.name })}
          tabIndex={0}
          className="max-h-[34rem] overflow-y-auto focus-visible:outline-offset-[-2px]"
        >
          {shiftMix(people).map((group) => (
            <section key={group.id}>
              <h3 className="sticky top-0 flex items-baseline justify-between gap-3 border-b border-border bg-gray-50 px-5 py-2 text-sm font-medium text-gray-700">
                <span>
                  {group.name}
                  {group.shift !== null && (
                    <span className="ml-2 font-normal tabular-nums text-gray-500">
                      {formatShiftHours(group.shift)}
                    </span>
                  )}
                </span>
                <span className="shrink-0 font-normal tabular-nums text-gray-500">
                  {peopleCount(group.people.length)}
                </span>
              </h3>
              <ul className="divide-y divide-gray-100">
                {group.people.map((person) => (
                  <li key={person.id} className="flex items-center justify-between gap-3 px-5 py-2 text-sm">
                    <span className="truncate text-gray-900">{person.name}</span>
                    {!person.is_active && <span className="text-gray-500">{t('Inactive')}</span>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Card>
  );
}

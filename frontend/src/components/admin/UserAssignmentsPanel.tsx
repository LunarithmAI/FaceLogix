import { useState } from 'react';
import type { ReactNode } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/ui/Loading';
import { ModalFooter } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { usersApi } from '@/services/users';
import type { ShiftSummary } from '@/types/shift';
import type { UnitSummary } from '@/types/unit';
import type { User } from '@/types/user';
import { formatApiDate, formatDisplayDate } from '@/utils/date';
import { formatShiftHours } from '@/utils/timeTrack';
import { translate as t } from '@/i18n';

interface UserAssignmentsPanelProps {
  user: User;
  units: UnitSummary[];
  shifts: ShiftSummary[];
  /** The API rejects past dates from managers. */
  canBackdate: boolean;
  onCancel: () => void;
  /** Runs after every attempt, because a unit can be saved before its shift fails. */
  onSettled: () => void;
  onSaved: (outcome: 'saved' | 'activated') => void;
}

interface Period {
  id: string;
  name: string;
  detail?: string;
  effective_from: string;
  effective_to: string | null;
}

function covers(period: { effective_from: string; effective_to: string | null }, date: string) {
  return (
    period.effective_from <= date && (period.effective_to === null || period.effective_to >= date)
  );
}

function currentLabel(assignment: { name: string } | null) {
  return assignment === null
    ? t('Currently not assigned')
    : t('Currently {{name}}', { name: assignment.name });
}

function History({
  title,
  periods,
  today,
  isPending,
  error,
  onRetry,
}: {
  title: string;
  periods: Period[];
  today: string;
  isPending: boolean;
  error: Error | null;
  onRetry: () => void;
}) {
  let body: ReactNode;
  if (isPending) {
    body = <Loading className="py-6" text={t('Loading history...')} />;
  } else if (error !== null) {
    body = (
      <div className="flex items-center justify-between gap-3 py-2 text-sm" role="alert">
        <p className="text-red-700">{t('This history could not be loaded.')}</p>
        <Button type="button" size="sm" variant="ghost" onClick={onRetry}>
          {t('Try again')}
        </Button>
      </div>
    );
  } else if (periods.length === 0) {
    body = <p className="py-2.5 text-sm text-gray-500">{t('Nothing assigned yet')}</p>;
  } else {
    body = (
      <ul className="divide-y divide-gray-100">
        {[...periods]
          .sort((a, b) => b.effective_from.localeCompare(a.effective_from))
          .map((period) => (
            <li key={period.id} className="flex items-start justify-between gap-4 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="font-medium text-gray-900">
                  {period.name}{' '}
                  {period.detail !== undefined && (
                    <span className="ml-1 font-normal tabular-nums text-gray-500">
                      {period.detail}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 tabular-nums text-gray-500">
                  {period.effective_to === null
                    ? t('Since {{date}}', { date: formatDisplayDate(period.effective_from) })
                    : t('{{from}} to {{to}}', {
                        from: formatDisplayDate(period.effective_from),
                        to: formatDisplayDate(period.effective_to),
                      })}
                </p>
              </div>
              {covers(period, today) && <Badge size="sm">{t('Current')}</Badge>}
              {period.effective_from > today && <Badge size="sm">{t('Upcoming')}</Badge>}
            </li>
          ))}
      </ul>
    );
  }
  return (
    <section>
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      {body}
    </section>
  );
}

export function UserAssignmentsPanel({
  user,
  units,
  shifts,
  canBackdate,
  onCancel,
  onSettled,
  onSaved,
}: UserAssignmentsPanelProps) {
  // Local calendar date: the UTC date is still yesterday in the morning east of Greenwich.
  const [today] = useState(() => formatApiDate());
  const [effectiveFrom, setEffectiveFrom] = useState(today);
  // null means untouched, so the field follows whatever applies on the chosen date.
  const [pickedUnitId, setPickedUnitId] = useState<string | null>(null);
  const [pickedShiftId, setPickedShiftId] = useState<string | null>(null);
  const [unitMissing, setUnitMissing] = useState(false);

  const unitHistory = useQuery({
    queryKey: ['users', user.id, 'unit-history'],
    queryFn: () => usersApi.getUnitAssignments(user.id),
  });
  const shiftHistory = useQuery({
    queryKey: ['users', user.id, 'shift-history'],
    queryFn: () => usersApi.getShiftAssignments(user.id),
  });

  const unitOnDate =
    unitHistory.data === undefined
      ? user.current_unit
      : (unitHistory.data.find((entry) => covers(entry, effectiveFrom))?.unit ?? null);
  const shiftOnDate =
    shiftHistory.data === undefined
      ? user.current_shift
      : (shiftHistory.data.find((entry) => covers(entry, effectiveFrom))?.shift ?? null);
  const unitId = pickedUnitId ?? unitOnDate?.id ?? '';
  const shiftId = pickedShiftId ?? shiftOnDate?.id ?? '';
  const unitChanged = unitId !== (unitOnDate?.id ?? '');
  const shiftChanged = shiftId !== (shiftOnDate?.id ?? '');

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (unitChanged) {
        await usersApi.setUnitAssignment(user.id, unitId || null, effectiveFrom);
      }
      if (shiftChanged) {
        await usersApi.setShiftAssignment(user.id, shiftId || null, effectiveFrom);
      }
    },
    onSettled,
    onSuccess: () => onSaved('saved'),
  });
  const activationMutation = useMutation({
    mutationFn: () => usersApi.activate(user.id, unitId, shiftId || undefined),
    onSettled,
    onSuccess: () => onSaved('activated'),
  });
  const error = saveMutation.error ?? activationMutation.error;

  // Keep the current value selectable even when its unit or shift has been archived since.
  const unitOptions = units.filter((unit) => unit.is_active || unit.id === unitOnDate?.id);
  const shiftOptions = shifts.filter((shift) => shift.is_active);
  if (shiftOnDate !== null && !shiftOptions.some((shift) => shift.id === shiftOnDate.id)) {
    shiftOptions.push(shiftOnDate);
  }

  const handleSubmit = () => {
    if (user.is_active) {
      saveMutation.mutate();
    } else if (unitId === '') {
      setUnitMissing(true);
    } else {
      activationMutation.mutate();
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}
    >
      {error !== null && <Alert className="mb-5">{t(error.message)}</Alert>}
      <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
        <div className="space-y-4">
          <Select
            label={t('Unit')}
            value={unitId}
            onChange={(event) => {
              setPickedUnitId(event.target.value);
              setUnitMissing(false);
            }}
            error={unitMissing ? t('Activation requires an assigned unit.') : undefined}
            helperText={
              unitChanged
                ? currentLabel(unitOnDate)
                : undefined
            }
          >
            <option value="">{t(user.is_active ? 'Not assigned' : 'Select unit')}</option>
            {unitOptions.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
              </option>
            ))}
          </Select>
          <Select
            label={t('Shift')}
            value={shiftId}
            onChange={(event) => setPickedShiftId(event.target.value)}
            helperText={
              shiftChanged
                ? currentLabel(shiftOnDate)
                : undefined
            }
          >
            <option value="">{t('Not assigned')}</option>
            {shiftOptions.map((shift) => (
              <option key={shift.id} value={shift.id}>
                {`${shift.name}, ${formatShiftHours(shift)}`}
              </option>
            ))}
          </Select>
          {user.is_active && (
            <Input
              label={t('Effective from')}
              type="date"
              value={effectiveFrom}
              min={canBackdate ? undefined : today}
              onChange={(event) => setEffectiveFrom(event.target.value)}
              helperText={
                canBackdate
                  ? t('The new assignment starts on this date.')
                  : t('Managers can change assignments from today on.')
              }
              required
            />
          )}
        </div>
        <div className="space-y-5 border-t border-border pt-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
          <History
            title={t('Unit history')}
            periods={(unitHistory.data ?? []).map((entry) => ({ ...entry, name: entry.unit.name }))}
            today={today}
            isPending={unitHistory.isPending}
            error={unitHistory.error}
            onRetry={() => void unitHistory.refetch()}
          />
          <History
            title={t('Shift history')}
            periods={(shiftHistory.data ?? []).map((entry) => ({
              ...entry,
              name: entry.shift.name,
              detail: formatShiftHours(entry.shift),
            }))}
            today={today}
            isPending={shiftHistory.isPending}
            error={shiftHistory.error}
            onRetry={() => void shiftHistory.refetch()}
          />
        </div>
      </div>
      <ModalFooter className="sm:mt-6">
        <Button type="button" variant="secondary" onClick={onCancel}>
          {t('Cancel')}
        </Button>
        <Button
          type="submit"
          disabled={user.is_active && !unitChanged && !shiftChanged}
          isLoading={saveMutation.isPending || activationMutation.isPending}
          loadingText={user.is_active ? t('Saving') : t('Activating')}
        >
          {user.is_active ? t('Save assignment') : t('Activate user')}
        </Button>
      </ModalFooter>
    </form>
  );
}

export default UserAssignmentsPanel;

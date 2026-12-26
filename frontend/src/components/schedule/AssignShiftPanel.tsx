import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { shiftsApi } from '@/services/shifts';
import type { Shift } from '@/types/shift';
import type { Unit } from '@/types/unit';
import type { User } from '@/types/user';
import { translate as t } from '@/i18n';
import { formatApiDate, formatDisplayDate } from '@/utils/date';
import { formatShiftHours } from '@/utils/timeTrack';
import { shiftMix } from './people';

interface AssignShiftPanelProps {
  units: Unit[];
  shifts: Shift[];
  /** Undefined while the user list is loading or unavailable. */
  people: User[] | undefined;
}

const CLEAR = 'none';

export function AssignShiftPanel({ units, shifts, people }: AssignShiftPanelProps) {
  const queryClient = useQueryClient();
  const [unitId, setUnitId] = useState('');
  const [choice, setChoice] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState(() => formatApiDate());
  const assignMutation = useMutation({
    mutationFn: ({ unit, shift, from }: { unit: Unit; shift: Shift | null; from: string }) =>
      shiftsApi.assignUnit(unit.id, shift?.id ?? null, from),
    onSuccess: () =>
      Promise.all(
        ['users', 'attendance', 'dashboard'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] })
        )
      ),
  });
  const activeUnits = units.filter((unit) => unit.is_active);
  const activeShifts = shifts.filter((shift) => shift.is_active);
  const unit = activeUnits.find((item) => item.id === unitId);
  const unitPeople = people?.filter((person) => person.current_unit?.id === unitId);
  const saved = assignMutation.isSuccess ? assignMutation.variables : undefined;
  const edit = (change: () => void) => {
    assignMutation.reset();
    change();
  };

  return (
    <Card padding="none" className="h-full">
      <h2 className="border-b border-border px-5 py-4 font-semibold">
        {t('Assign a shift to a unit')}
      </h2>
      <form
        className="space-y-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (unit === undefined || choice === '') return;
          assignMutation.mutate({
            unit,
            shift: activeShifts.find((shift) => shift.id === choice) ?? null,
            from: effectiveFrom,
          });
        }}
      >
        <Select
          label={t('Unit')}
          value={unitId}
          onChange={(event) => edit(() => setUnitId(event.target.value))}
          helperText={
            unit === undefined || unitPeople === undefined
              ? undefined
              : unitPeople.length === 0
                ? t('Nobody is in this unit today.')
                : t('Today: {{shifts}}', {
                    shifts: shiftMix(unitPeople)
                      .map((group) => `${group.name} (${group.people.length})`)
                      .join(', '),
                  })
          }
          required
        >
          <option value="">{t('Select unit')}</option>
          {activeUnits.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label={t('Shift')}
            value={choice}
            onChange={(event) => edit(() => setChoice(event.target.value))}
            required
          >
            <option value="">{t('Select shift')}</option>
            {activeShifts.map((shift) => (
              <option key={shift.id} value={shift.id}>
                {`${shift.name}, ${formatShiftHours(shift)}`}
              </option>
            ))}
            <option value={CLEAR}>{t('Remove current shift')}</option>
          </Select>
          <Input
            label={t('Effective from')}
            type="date"
            value={effectiveFrom}
            onChange={(event) => edit(() => setEffectiveFrom(event.target.value))}
            required
          />
        </div>
        <p className="text-sm text-gray-500">
          {t('Applies to everyone who is in the unit on that date.')}
        </p>
        {assignMutation.error !== null && <Alert>{t(assignMutation.error.message)}</Alert>}
        {saved !== undefined && (
          <Alert variant="success">
            {saved.shift === null
              ? t('Shift removed from {{unit}} from {{date}}', {
                  unit: saved.unit.name,
                  date: formatDisplayDate(saved.from),
                })
              : t('{{shift}} applied to {{unit}} from {{date}}', {
                  shift: saved.shift.name,
                  unit: saved.unit.name,
                  date: formatDisplayDate(saved.from),
                })}
          </Alert>
        )}
        <Button type="submit" variant="secondary" isLoading={assignMutation.isPending}>
          {t('Apply to unit')}
        </Button>
      </form>
    </Card>
  );
}

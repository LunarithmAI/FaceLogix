import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ModalFooter } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { calendarApi } from '@/services/calendar';
import type { CalendarException, CalendarExceptionKind } from '@/services/calendar';
import type { Unit } from '@/types/unit';
import { translate as t } from '@/i18n';
import { initialFocus } from './initialFocus';
import { KindIcon } from './KindIcon';

interface ExceptionFormProps {
  /** Date the form opens on when adding. */
  date: string;
  exception?: CalendarException;
  units: Unit[];
  onSaved: (exception: CalendarException) => void;
  onDelete: (exception: CalendarException) => void;
  onClose: () => void;
}

const kinds: { value: CalendarExceptionKind; label: string; effect: string }[] = [
  {
    value: 'holiday',
    label: 'Holiday',
    effect: 'Nobody is scheduled, even if their shift runs that weekday.',
  },
  {
    value: 'working_day',
    label: 'Working day',
    effect: 'Everyone with a shift is scheduled, even outside its weekdays.',
  },
];

export function ExceptionForm({
  date,
  exception,
  units,
  onSaved,
  onDelete,
  onClose,
}: ExceptionFormProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(exception?.name ?? '');
  const [exceptionDate, setExceptionDate] = useState(exception?.exception_date ?? date);
  const [kind, setKind] = useState<CalendarExceptionKind>(exception?.kind ?? 'holiday');
  const [unitId, setUnitId] = useState(exception?.unit_id ?? '');
  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: name.trim(),
        exception_date: exceptionDate,
        kind,
        unit_id: unitId || null,
      };
      return exception === undefined
        ? calendarApi.create(payload)
        : calendarApi.update(exception.id, payload);
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ['calendar-exceptions'] });
      onSaved(saved);
    },
  });
  // Keep an archived unit selectable only on the exception that already points at it.
  const selectableUnits = units.filter(
    (unit) => unit.is_active || unit.id === exception?.unit_id
  );

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        saveMutation.mutate();
      }}
    >
      {saveMutation.error !== null && <Alert>{t(saveMutation.error.message)}</Alert>}
      <Input
        ref={initialFocus}
        label={t('Name')}
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={255}
        pattern=".*\S.*"
        required
      />
      <Input
        label={t('Date')}
        type="date"
        value={exceptionDate}
        onChange={(event) => setExceptionDate(event.target.value)}
        required
      />
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-gray-800">{t('Kind')}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {kinds.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer gap-3 rounded-lg border border-gray-300 p-3 text-sm has-[:checked]:border-primary-500 has-[:checked]:bg-primary-50"
            >
              <input
                type="radio"
                name="exception-kind"
                value={option.value}
                className="mt-0.5 h-4 w-4 shrink-0 accent-primary-600"
                checked={kind === option.value}
                onChange={() => setKind(option.value)}
              />
              <span>
                <span className="flex items-center gap-1.5 font-medium text-gray-900">
                  {t(option.label)}
                  <KindIcon kind={option.value} className="text-gray-600" />
                </span>
                <span className="mt-0.5 block text-gray-600">{t(option.effect)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <Select
        label={t('Scope')}
        value={unitId}
        onChange={(event) => setUnitId(event.target.value)}
        helperText={t("A unit's own exception wins over one for the whole organization.")}
      >
        <option value="">{t('Whole organization')}</option>
        {selectableUnits.map((unit) => (
          <option key={unit.id} value={unit.id}>
            {unit.name}
          </option>
        ))}
      </Select>
      <ModalFooter>
        {exception !== undefined && (
          <Button
            type="button"
            variant="ghost"
            className="text-red-700 sm:mr-auto"
            onClick={() => onDelete(exception)}
          >
            {t('Delete')}
          </Button>
        )}
        <Button type="button" variant="secondary" onClick={onClose}>
          {t('Cancel')}
        </Button>
        <Button type="submit" isLoading={saveMutation.isPending} loadingText={t('Saving...')}>
          {exception === undefined ? t('Add exception') : t('Save exception')}
        </Button>
      </ModalFooter>
    </form>
  );
}

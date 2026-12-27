import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { TimeAxis } from '@/components/attendance/TimeTrack';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ModalFooter } from '@/components/ui/Modal';
import { shiftsApi } from '@/services/shifts';
import type { CreateShiftRequest, Shift, UpdateShiftRequest } from '@/types/shift';
import { translate as t } from '@/i18n';
import { formatDuration } from '@/utils/date';
import { formatClock, shiftWindow } from '@/utils/timeTrack';
import { DAY } from './coverage';
import { initialFocus } from './initialFocus';
import { ShiftTrack } from './ShiftTrack';
import { shortWeekday, WEEKDAYS } from './weekdays';

interface ShiftFormProps {
  /** Starting values: the shift being edited, or the one being duplicated. */
  source?: Shift;
  /** Set when saving should change an existing shift instead of adding one. */
  shiftId?: string;
  /** The API refuses timing changes once a shift has assignments. */
  timingLocked?: boolean;
  onClose: () => void;
}

const MAX_GRACE = 720;

function changedFields(current: Shift, next: CreateShiftRequest): UpdateShiftRequest {
  const before: CreateShiftRequest = {
    name: current.name,
    start_time: current.start_time.slice(0, 5),
    end_time: current.end_time.slice(0, 5),
    late_grace_minutes: current.late_grace_minutes,
    early_departure_grace_minutes: current.early_departure_grace_minutes,
    scheduled_weekdays: current.scheduled_weekdays,
  };
  return Object.fromEntries(
    Object.entries(next).filter(
      ([key, value]) =>
        JSON.stringify(value) !== JSON.stringify(before[key as keyof CreateShiftRequest])
    )
  );
}

export function ShiftForm({ source, shiftId, timingLocked = false, onClose }: ShiftFormProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(shiftId === undefined ? '' : (source?.name ?? ''));
  const [startTime, setStartTime] = useState(source?.start_time.slice(0, 5) ?? '09:00');
  const [endTime, setEndTime] = useState(source?.end_time.slice(0, 5) ?? '17:00');
  const [lateGrace, setLateGrace] = useState(String(source?.late_grace_minutes ?? 15));
  const [earlyGrace, setEarlyGrace] = useState(String(source?.early_departure_grace_minutes ?? 0));
  const [weekdays, setWeekdays] = useState(source?.scheduled_weekdays ?? [0, 1, 2, 3, 4]);

  const values: CreateShiftRequest = {
    name: name.trim(),
    start_time: startTime,
    end_time: endTime,
    late_grace_minutes: Number(lateGrace),
    early_departure_grace_minutes: Number(earlyGrace),
    scheduled_weekdays: weekdays,
  };
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (shiftId === undefined || source === undefined) {
        await shiftsApi.create(values);
        return;
      }
      // Sending an unchanged start time is enough for the API to reject a simple rename.
      const changes = changedFields(source, values);
      if (Object.keys(changes).length > 0) await shiftsApi.update(shiftId, changes);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['shifts'] });
      onClose();
    },
  });

  const hasTimes = startTime !== '' && endTime !== '';
  const sameTimes = hasTimes && startTime === endTime;
  const preview = hasTimes && !sameTimes ? shiftWindow(values) : null;

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!sameTimes) saveMutation.mutate();
      }}
    >
      {saveMutation.error !== null && <Alert>{t(saveMutation.error.message)}</Alert>}
      <Input
        ref={initialFocus}
        label={t('Shift name')}
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={255}
        pattern=".*\S.*"
        required
      />

      {timingLocked && (
        <Alert variant="info">
          {t(
            'People are assigned to this shift, so its hours, grace and weekdays are fixed. To change them, duplicate the shift and move people to the copy.'
          )}
        </Alert>
      )}

      <fieldset disabled={timingLocked} className="space-y-5">
        <legend className="sr-only">{t('Hours')}</legend>
        <div className="grid grid-cols-2 gap-4">
          <Input
            label={t('Starts')}
            type="time"
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
            required
          />
          <Input
            label={t('Ends')}
            type="time"
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
            error={sameTimes ? t('Must differ from the start') : undefined}
            required
          />
          <Input
            label={t('Late grace (min)')}
            type="number"
            min={0}
            max={MAX_GRACE}
            value={lateGrace}
            onChange={(event) => setLateGrace(event.target.value)}
            required
          />
          <Input
            label={t('Early grace (min)')}
            type="number"
            min={0}
            max={MAX_GRACE}
            value={earlyGrace}
            onChange={(event) => setEarlyGrace(event.target.value)}
            required
          />
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-gray-800">
            {t('Scheduled weekdays')}
          </legend>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {WEEKDAYS.map((day, index) => (
              <label
                key={day}
                className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-300 px-2 text-sm text-gray-700 has-[:checked]:border-primary-500 has-[:checked]:bg-primary-50 has-[:checked]:text-primary-800 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 pointer-coarse:min-h-11"
              >
                <input
                  type="checkbox"
                  aria-label={t(day)}
                  className="h-4 w-4 accent-primary-600"
                  checked={weekdays.includes(index)}
                  onChange={(event) =>
                    setWeekdays((current) =>
                      event.target.checked
                        ? [...current, index].sort((a, b) => a - b)
                        : current.filter((value) => value !== index)
                    )
                  }
                />
                {shortWeekday(index)}
              </label>
            ))}
          </div>
          {weekdays.length === 0 && (
            <p className="mt-2 text-sm text-gray-600">
              {t('With no weekdays, this shift runs only on working days added in the calendar.')}
            </p>
          )}
        </fieldset>
      </fieldset>

      {preview !== null && (
        <div className="border-t border-border pt-4">
          <div className="px-4">
            <ShiftTrack shift={values} />
            <TimeAxis domain={DAY} />
          </div>
          <p className="mt-2 text-sm tabular-nums text-gray-600">
            {t('{{duration}} long. Late after {{late}}. Leaving before {{early}} counts as early.', {
              duration: formatDuration(preview.end - preview.start),
              late: formatClock(preview.start + values.late_grace_minutes),
              early: formatClock(preview.end - values.early_departure_grace_minutes),
            })}
            {preview.end > DAY.end && ` ${t('Ends the next day.')}`}
          </p>
        </div>
      )}

      <ModalFooter>
        <Button type="button" variant="secondary" onClick={onClose}>
          {t('Cancel')}
        </Button>
        <Button type="submit" isLoading={saveMutation.isPending} loadingText={t('Saving...')}>
          {shiftId === undefined ? t('Add shift') : t('Save shift')}
        </Button>
      </ModalFooter>
    </form>
  );
}

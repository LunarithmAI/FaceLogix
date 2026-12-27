import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ModalFooter } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { unitsApi } from '@/services/units';
import type { Unit, UnitKind } from '@/types/unit';
import { translate as t } from '@/i18n';
import { initialFocus } from './initialFocus';

interface UnitFormProps {
  unit?: Unit;
  /** The API refuses a new kind once people have been assigned to the unit. */
  kindLocked?: boolean;
  onSaved: (unit: Unit) => void;
  onClose: () => void;
}

export function UnitForm({ unit, kindLocked = false, onSaved, onClose }: UnitFormProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(unit?.name ?? '');
  const [kind, setKind] = useState<UnitKind>(unit?.kind ?? 'department');
  const saveMutation = useMutation({
    mutationFn: () => {
      const values = { name: name.trim(), kind };
      return unit === undefined ? unitsApi.create(values) : unitsApi.update(unit.id, values);
    },
    onSuccess: async (saved) => {
      // A rename also shows up on every person in the unit.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['units'] }),
        queryClient.invalidateQueries({ queryKey: ['users'] }),
      ]);
      onSaved(saved);
    },
  });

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
        label={t('Unit name')}
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={255}
        pattern=".*\S.*"
        required
      />
      <Select
        label={t('Unit kind')}
        value={kind}
        onChange={(event) => setKind(event.target.value as UnitKind)}
        disabled={kindLocked}
        helperText={kindLocked ? t('Fixed while people are assigned to this unit.') : undefined}
      >
        <option value="department">{t('Department')}</option>
        <option value="class">{t('Class')}</option>
      </Select>
      <ModalFooter>
        <Button type="button" variant="secondary" onClick={onClose}>
          {t('Cancel')}
        </Button>
        <Button type="submit" isLoading={saveMutation.isPending} loadingText={t('Saving...')}>
          {unit === undefined ? t('Add unit') : t('Save unit')}
        </Button>
      </ModalFooter>
    </form>
  );
}

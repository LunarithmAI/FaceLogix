import { useQuery } from '@tanstack/react-query';
import { Select } from '@/components/ui/Select';
import { shiftsApi } from '@/services/shifts';
import { unitsApi } from '@/services/units';
import { translate as t } from '@/i18n';

interface ScopeFiltersProps {
  unitId: string;
  shiftId: string;
  onUnitChange: (unitId: string) => void;
  onShiftChange: (shiftId: string) => void;
  /** Show visible labels; otherwise the "All ..." option names the control. */
  labelled?: boolean;
}

export function ScopeFilters({
  unitId,
  shiftId,
  onUnitChange,
  onShiftChange,
  labelled = false,
}: ScopeFiltersProps) {
  const unitsQuery = useQuery({
    queryKey: ['units', 'active'],
    queryFn: ({ signal }) => unitsApi.list(false, signal),
  });
  const shiftsQuery = useQuery({
    queryKey: ['shifts', 'active'],
    queryFn: ({ signal }) => shiftsApi.list(false, signal),
  });
  return (
    <>
      <Select
        label={labelled ? t('Unit') : undefined}
        aria-label={labelled ? undefined : t('Unit')}
        value={unitId}
        onChange={(event) => onUnitChange(event.target.value)}
      >
        <option value="">{t('All units')}</option>
        {(unitsQuery.data ?? []).map((unit) => (
          <option key={unit.id} value={unit.id}>
            {unit.name}
          </option>
        ))}
      </Select>
      <Select
        label={labelled ? t('Shift') : undefined}
        aria-label={labelled ? undefined : t('Shift')}
        value={shiftId}
        onChange={(event) => onShiftChange(event.target.value)}
      >
        <option value="">{t('All shifts')}</option>
        {(shiftsQuery.data ?? []).map((shift) => (
          <option key={shift.id} value={shift.id}>
            {shift.name}
          </option>
        ))}
      </Select>
    </>
  );
}

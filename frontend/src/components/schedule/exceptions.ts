import type { CalendarException } from '@/services/calendar';
import { translate as t } from '@/i18n';

export function kindLabel(exception: Pick<CalendarException, 'kind'>): string {
  return t(exception.kind === 'holiday' ? 'Holiday' : 'Working day');
}

/** "Holiday, whole organization" or "Working day, Assembly Line A". */
export function describeException(
  exception: CalendarException,
  unitNames: Map<string, string>
): string {
  const scope =
    exception.unit_id === null
      ? t('whole organization')
      : (unitNames.get(exception.unit_id) ?? t('one unit'));
  return `${kindLabel(exception)}, ${scope}`;
}

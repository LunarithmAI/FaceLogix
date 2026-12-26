import type { ShiftSummary } from '@/types/shift';
import type { User } from '@/types/user';
import { translate as t } from '@/i18n';

export interface ShiftGroup {
  id: string;
  name: string;
  shift: ShiftSummary | null;
  people: User[];
}

/** People grouped by today's shift, earliest start first and "no shift" last. */
export function shiftMix(people: User[]): ShiftGroup[] {
  const groups = new Map<string, ShiftGroup>();
  for (const person of people) {
    const shift = person.current_shift;
    const id = shift?.id ?? 'none';
    const group = groups.get(id) ?? { id, name: shift?.name ?? t('No shift'), shift, people: [] };
    group.people.push(person);
    groups.set(id, group);
  }
  return [...groups.values()].sort((a, b) =>
    (a.shift?.start_time ?? '99').localeCompare(b.shift?.start_time ?? '99')
  );
}

export function peopleCount(count: number): string {
  return count === 1 ? t('1 person') : t('{{count}} people', { count });
}

import { getCurrentLanguage, translate as t } from '@/i18n';
import { formatDate } from '@/utils/date';

/** Same order as the API: 0 is Monday. */
export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

/** Two-letter label in the current language ("Mo", "T2"). 2024-01-01 was a Monday. */
export function shortWeekday(index: number): string {
  return formatDate(`2024-01-0${index + 1}`, getCurrentLanguage() === 'vi' ? 'EEEEE' : 'EEEEEE');
}

export function weekdayNames(days: number[]): string {
  if (days.length === 7) return t('Every day');
  if (days.length === 0) return t('No weekdays');
  return days.map((day) => t(WEEKDAYS[day])).join(', ');
}

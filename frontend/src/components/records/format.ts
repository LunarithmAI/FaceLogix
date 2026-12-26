import { addDays, parseISO } from 'date-fns';
import { getCurrentLanguage } from '@/i18n';
import { formatApiDate, formatDate } from '@/utils/date';

export function formatNumber(value: number): string {
  return value.toLocaleString(getCurrentLanguage() === 'vi' ? 'vi-VN' : 'en-US');
}

/** Whole percentage, or a dash when there is nothing to divide by. */
export function formatShare(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : '–';
}

export function shiftDay(day: string, amount: number): string {
  return formatApiDate(addDays(parseISO(day), amount));
}

export function isApiDate(value: string | null): value is string {
  return (
    value !== null &&
    /^[12]\d{3}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(parseISO(value).getTime())
  );
}

/** Compact axis date: "26 Dec", or "26/12" in Vietnamese, where month names are numbers. */
export function formatAxisDate(day: string, withWeekday: boolean): string {
  const pattern = getCurrentLanguage() === 'vi' ? 'd/M' : 'd MMM';
  return formatDate(day, withWeekday ? `EEEEEE ${pattern}` : pattern);
}

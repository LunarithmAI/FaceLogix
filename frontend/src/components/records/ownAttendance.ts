import type { AttendanceLog } from '@/types/attendance';
import type { ShiftSummary } from '@/types/shift';
import { shiftDay } from '@/components/records/format';
import { formatApiDate } from '@/utils/date';
import { minutesOnDay, shiftWindow } from '@/utils/timeTrack';

export interface AttendedDay {
  date: string;
  checkIn: AttendanceLog | null;
  checkOut: AttendanceLog | null;
}

/** Pairs a person's events by schedule date, newest day first. */
export function toAttendedDays(logs: AttendanceLog[]): AttendedDay[] {
  const days = new Map<string, AttendedDay>();
  logs.forEach((log) => {
    const date = log.schedule_date ?? formatApiDate(new Date(log.timestamp));
    const day = days.get(date) ?? { date, checkIn: null, checkOut: null };
    if (log.check_type === 'check_in') day.checkIn = log;
    else day.checkOut = log;
    days.set(date, day);
  });
  return [...days.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/** The schedule date being worked now: an overnight shift belongs to the day it started. */
export function currentScheduleDay(shift: ShiftSummary | null, now: Date): string {
  const today = formatApiDate(now);
  if (shift === null) return today;
  const yesterday = shiftDay(today, -1);
  const isStillRunning = minutesOnDay(now, yesterday) < shiftWindow(shift).end;
  return isStillRunning && runsOn(shift, yesterday) ? yesterday : today;
}

/** Weekly pattern only; the calendar's holidays and extra working days are not visible here. */
export function runsOn(shift: ShiftSummary, day: string): boolean {
  const [year, month, date] = day.split('-').map(Number);
  const mondayFirst = (new Date(year, month - 1, date).getDay() + 6) % 7;
  return shift.scheduled_weekdays.includes(mondayFirst);
}

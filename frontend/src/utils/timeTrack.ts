/** Minutes counted from local midnight of a schedule date; overnight shifts run past 1440. */
export interface TimeWindow {
  start: number;
  end: number;
}

const MINUTES_PER_DAY = 24 * 60;

export function clockToMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export function shiftWindow(shift: { start_time: string; end_time: string }): TimeWindow {
  const start = clockToMinutes(shift.start_time);
  const end = clockToMinutes(shift.end_time);
  return { start, end: end <= start ? end + MINUTES_PER_DAY : end };
}

export function minutesOnDay(timestamp: string | Date, day: string): number {
  const [year, month, date] = day.split('-').map(Number);
  const midnight = new Date(year, month - 1, date).getTime();
  return (new Date(timestamp).getTime() - midnight) / 60_000;
}

/** Whole-hour axis that covers every window with an hour of slack on each side. */
export function trackDomain(windows: TimeWindow[]): TimeWindow {
  if (windows.length === 0) return { start: 6 * 60, end: 20 * 60 };
  const start = Math.min(...windows.map((window) => window.start)) - 60;
  const end = Math.max(...windows.map((window) => window.end)) + 60;
  return { start: Math.max(0, Math.floor(start / 60) * 60), end: Math.ceil(end / 60) * 60 };
}

export function positionPercent(minute: number, domain: TimeWindow): number {
  const ratio = (minute - domain.start) / (domain.end - domain.start);
  return Math.min(100, Math.max(0, ratio * 100));
}

export function formatClock(minute: number): string {
  const wrapped = ((Math.floor(minute) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours = Math.floor(wrapped / 60);
  return `${String(hours).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`;
}

export function formatShiftHours(shift: { start_time: string; end_time: string }): string {
  return `${shift.start_time.slice(0, 5)}–${shift.end_time.slice(0, 5)}`;
}

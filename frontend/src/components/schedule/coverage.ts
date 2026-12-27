import type { ShiftSummary } from '@/types/shift';
import { shiftWindow, type TimeWindow } from '@/utils/timeTrack';

export const DAY: TimeWindow = { start: 0, end: 24 * 60 };

/** A shift folded onto one 00:00 to 24:00 axis: overnight shifts become two pieces. */
export function foldOntoDay(window: TimeWindow): TimeWindow[] {
  if (window.end <= DAY.end) return [window];
  return [
    { start: 0, end: window.end - DAY.end },
    { start: window.start, end: DAY.end },
  ];
}

export interface CoverageSegment extends TimeWindow {
  /** How many shifts run at the same time. */
  count: number;
}

/** What runs on one weekday, counting the tail of an overnight shift from the day before. */
export function coverageForWeekday(shifts: ShiftSummary[], weekday: number): CoverageSegment[] {
  const previousDay = (weekday + 6) % 7;
  const windows = shifts.flatMap((shift) => {
    const window = shiftWindow(shift);
    const pieces: TimeWindow[] = [];
    if (shift.scheduled_weekdays.includes(weekday)) {
      pieces.push({ start: window.start, end: Math.min(window.end, DAY.end) });
    }
    if (shift.scheduled_weekdays.includes(previousDay) && window.end > DAY.end) {
      pieces.push({ start: 0, end: window.end - DAY.end });
    }
    return pieces;
  });
  const edges = [
    ...new Set([DAY.start, DAY.end, ...windows.flatMap((window) => [window.start, window.end])]),
  ].sort((a, b) => a - b);

  const segments: CoverageSegment[] = [];
  for (let index = 0; index < edges.length - 1; index += 1) {
    const start = edges[index];
    const end = edges[index + 1];
    const count = windows.filter((window) => window.start <= start && window.end >= end).length;
    const last = segments[segments.length - 1];
    if (last !== undefined && last.count === count) last.end = end;
    else segments.push({ start, end, count });
  }
  return segments;
}

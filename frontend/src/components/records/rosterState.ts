import type { DailyAttendanceUser } from '@/types/attendance';
import type { Shift } from '@/types/shift';
import { minutesOnDay, shiftWindow, type TimeWindow } from '@/utils/timeTrack';

export const rosterStates = ['missing', 'late', 'due_later', 'on_time', 'other'] as const;
export type RosterState = (typeof rosterStates)[number];

export interface RosterRow {
  person: DailyAttendanceUser;
  state: RosterState;
  /** Scheduled hours; undefined when the person was not scheduled that day. */
  window: TimeWindow | undefined;
  checkIn: number | null;
  checkOut: number | null;
  /** The scheduled shift has ended. */
  isOver: boolean;
}

export function toRosterRow(
  person: DailyAttendanceUser,
  shift: Shift | undefined,
  day: string,
  now: number
): RosterRow {
  const hours = shift === undefined ? undefined : shiftWindow(shift);
  const checkIn =
    person.check_in === null
      ? null
      : Math.floor(minutesOnDay(person.check_in.event_time, day));
  const checkOut =
    person.check_out === null
      ? null
      : Math.floor(minutesOnDay(person.check_out.event_time, day));

  let state: RosterState;
  if (person.check_in !== null) {
    const status = person.check_in.status;
    state = status === 'late' ? 'late' : status === 'on_time' ? 'on_time' : 'other';
  } else if (!person.scheduled) {
    state = 'other';
  } else if (
    // The API reports everyone without a check-in as absent, even before their shift starts.
    now < 0 ||
    (hours !== undefined && shift !== undefined && hours.start + shift.late_grace_minutes > now)
  ) {
    state = 'due_later';
  } else {
    state = 'missing';
  }

  return {
    person,
    state,
    window: person.scheduled ? hours : undefined,
    checkIn,
    checkOut,
    isOver: hours === undefined ? now >= 24 * 60 : hours.end <= now,
  };
}

export type RosterSort = 'status' | 'name' | 'shift' | 'check_in';

const byName = (a: RosterRow, b: RosterRow) =>
  a.person.user_name.localeCompare(b.person.user_name);
const shiftStart = (row: RosterRow) => row.window?.start ?? Number.POSITIVE_INFINITY;
const compare = (a: number, b: number) => (a === b ? 0 : a < b ? -1 : 1);

export function sortRoster(rows: RosterRow[], sort: RosterSort): RosterRow[] {
  const comparators: Record<RosterSort, (a: RosterRow, b: RosterRow) => number> = {
    status: (a, b) =>
      rosterStates.indexOf(a.state) - rosterStates.indexOf(b.state) ||
      compare(shiftStart(a), shiftStart(b)),
    name: byName,
    shift: (a, b) => compare(shiftStart(a), shiftStart(b)),
    check_in: (a, b) =>
      compare(a.checkIn ?? Number.POSITIVE_INFINITY, b.checkIn ?? Number.POSITIVE_INFINITY),
  };
  return [...rows].sort((a, b) => comparators[sort](a, b) || byName(a, b));
}

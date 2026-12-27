import { describe, expect, it } from 'vitest';
import { sortRoster, toRosterRow } from '@/components/records/rosterState';
import type { DailyAttendanceUser } from '@/types/attendance';
import type { Shift } from '@/types/shift';

const shift = {
  id: 'shift',
  start_time: '08:00:00',
  end_time: '16:00:00',
  late_grace_minutes: 10,
} as Shift;

function person(name: string, status: string, checkedIn = false): DailyAttendanceUser {
  return {
    user_id: name,
    user_name: name,
    unit_id: null,
    unit_name: null,
    shift_id: 'shift',
    shift_name: 'Day',
    scheduled: status !== 'not_scheduled',
    check_in: checkedIn
      ? ({ status, event_time: '2026-12-26T08:30:00' } as DailyAttendanceUser['check_in'])
      : null,
    check_out: null,
    status,
  };
}

describe('roster states', () => {
  const day = '2026-12-26';

  it('only calls someone missing once their shift and grace period have started', () => {
    const absent = person('A', 'absent');
    expect(toRosterRow(absent, shift, day, 8 * 60 + 9).state).toBe('due_later');
    expect(toRosterRow(absent, shift, day, 8 * 60 + 10).state).toBe('missing');
    expect(toRosterRow(absent, shift, day, 9 * 60).isOver).toBe(false);
    expect(toRosterRow(absent, shift, day, 16 * 60)).toMatchObject({
      state: 'missing',
      isOver: true,
    });
  });

  it('treats a future day as due later even without a known shift', () => {
    expect(toRosterRow(person('A', 'absent'), undefined, day, -60).state).toBe('due_later');
  });

  it('puts missing and late people first', () => {
    const rows = [
      person('On time', 'on_time', true),
      person('Off', 'not_scheduled'),
      person('Late', 'late', true),
      person('Missing', 'absent'),
    ].map((entry) => toRosterRow(entry, shift, day, 12 * 60));
    expect(sortRoster(rows, 'status').map((row) => row.person.user_name)).toEqual([
      'Missing',
      'Late',
      'On time',
      'Off',
    ]);
  });
});

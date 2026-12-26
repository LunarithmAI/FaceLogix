import { describe, expect, it } from 'vitest';
import { axisTicks, sumDays, toColumns } from '@/components/records/reportData';
import { mergeUnitSummaries } from '@/components/records/reportQueries';
import { shiftDay } from '@/components/records/format';
import type { ReportDailySummary, UnitAttendanceSummary } from '@/types/attendance';

function day(date: string, scheduled: number, onTime: number, late: number): ReportDailySummary {
  const checkIns = onTime + late;
  return {
    date,
    total_users: scheduled,
    check_ins: checkIns,
    check_outs: checkIns,
    on_time: onTime,
    late,
    absent: scheduled - checkIns,
    unknown_attempts: 0,
    on_time_percentage: checkIns > 0 ? (onTime / checkIns) * 100 : 0,
  };
}

function unit(scheduled: number, present: number): UnitAttendanceSummary {
  return {
    unit: { id: 'a', name: 'A', kind: 'department', is_active: true },
    scheduled_person_days: scheduled,
    present_person_days: present,
    absent_person_days: Math.max(0, scheduled - present),
    on_time: present,
    late: 0,
    attendance_rate: scheduled > 0 ? (present / scheduled) * 100 : 0,
  };
}

describe('report totals', () => {
  it('weighs days by people, so days off do not drag the on-time rate down', () => {
    const totals = sumDays([day('2026-12-26', 10, 9, 1), day('2026-12-27', 0, 0, 0)]);
    expect(totals.onTime / totals.checkIns).toBe(0.9);
    expect(totals.absent).toBe(0);
  });

  it('keeps short ranges daily and groups long ranges into ISO weeks', () => {
    const days = (count: number) =>
      Array.from({ length: count }, (_, index) => day(shiftDay('2026-01-01', index), 1, 1, 0));
    expect(toColumns(days(62))).toMatchObject({ isWeekly: false });
    const weekly = toColumns(days(365));
    expect(weekly.isWeekly).toBe(true);
    expect(weekly.columns).toHaveLength(53);
    expect(weekly.columns[1]).toMatchObject({
      from: '2026-01-05',
      to: '2026-01-11',
      scheduled: 7,
    });
  });

  it('gives an empty range a usable axis', () => {
    expect(axisTicks(0)).toEqual([0, 1]);
    expect(axisTicks(3)).toEqual([0, 1, 2, 3]);
    expect(axisTicks(60)).toEqual([0, 20, 40, 60]);
  });

  it('merges monthly unit summaries without clamping rates above 100%', () => {
    expect(mergeUnitSummaries([[unit(10, 12)], [unit(10, 10)]])).toEqual([
      expect.objectContaining({
        scheduled_person_days: 20,
        present_person_days: 22,
        absent_person_days: 0,
        attendance_rate: expect.closeTo(110) as number,
      }),
    ]);
  });
});

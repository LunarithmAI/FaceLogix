import { getISODay, parseISO } from 'date-fns';
import { shiftDay } from '@/components/records/format';
import type { ReportDailySummary } from '@/types/attendance';

/** One column of the chart: a day, or a week when the range is too long for days. */
export interface PeriodTotals {
  from: string;
  to: string;
  scheduled: number;
  checkIns: number;
  checkOuts: number;
  onTime: number;
  late: number;
  absent: number;
}

const MAX_DAY_COLUMNS = 62;

export function sumDays(days: ReportDailySummary[]): PeriodTotals {
  const sum = (pick: (day: ReportDailySummary) => number) =>
    days.reduce((total, day) => total + pick(day), 0);
  return {
    from: days[0]?.date ?? '',
    to: days[days.length - 1]?.date ?? '',
    scheduled: sum((day) => day.total_users),
    checkIns: sum((day) => day.check_ins),
    checkOuts: sum((day) => day.check_outs),
    onTime: sum((day) => day.on_time),
    late: sum((day) => day.late),
    absent: sum((day) => day.absent),
  };
}

export function toColumns(days: ReportDailySummary[]): {
  columns: PeriodTotals[];
  isWeekly: boolean;
} {
  if (days.length <= MAX_DAY_COLUMNS) {
    return { columns: days.map((day) => sumDays([day])), isWeekly: false };
  }
  const weeks = new Map<string, ReportDailySummary[]>();
  days.forEach((day) => {
    const monday = shiftDay(day.date, 1 - getISODay(parseISO(day.date)));
    weeks.set(monday, [...(weeks.get(monday) ?? []), day]);
  });
  return { columns: [...weeks.values()].map(sumDays), isWeekly: true };
}

/** Round axis values from zero up to at least the largest column. */
export function axisTicks(maximum: number): number[] {
  if (maximum <= 0) return [0, 1];
  const rough = maximum / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(
    1,
    [1, 2, 5, 10].map((factor) => factor * magnitude).find((value) => value >= rough) ?? rough
  );
  const count = Math.ceil(maximum / step);
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}

import { shiftDay } from '@/components/records/format';
import { reportsApi } from '@/services/reports';
import type { ReportDailySummary, UnitAttendanceSummary } from '@/types/attendance';

const CHUNK_DAYS = 31;

/**
 * The API works through a range day by day and a full year outlasts the request timeout,
 * so long periods are read a month at a time.
 */
async function readInChunks<Result>(
  from: string,
  to: string,
  read: (from: string, to: string) => Promise<Result>
): Promise<Result[]> {
  const results: Result[] = [];
  for (let start = from; start <= to; start = shiftDay(start, CHUNK_DAYS)) {
    const end = shiftDay(start, CHUNK_DAYS - 1);
    results.push(await read(start, end < to ? end : to));
  }
  return results;
}

export async function loadDailySummaries(
  from: string,
  to: string,
  signal: AbortSignal
): Promise<ReportDailySummary[]> {
  const chunks = await readInChunks(from, to, (start, end) =>
    reportsApi.getDailySummaries(start, end, signal)
  );
  return chunks.flat();
}

export function mergeUnitSummaries(chunks: UnitAttendanceSummary[][]): UnitAttendanceSummary[] {
  const units = new Map<string, UnitAttendanceSummary>();
  chunks.flat().forEach((part) => {
    const total = units.get(part.unit.id);
    if (total === undefined) {
      units.set(part.unit.id, part);
      return;
    }
    const scheduled = total.scheduled_person_days + part.scheduled_person_days;
    const present = total.present_person_days + part.present_person_days;
    units.set(part.unit.id, {
      unit: part.unit,
      scheduled_person_days: scheduled,
      present_person_days: present,
      absent_person_days: Math.max(0, scheduled - present),
      on_time: total.on_time + part.on_time,
      late: total.late + part.late,
      attendance_rate: scheduled > 0 ? (present / scheduled) * 100 : 0,
    });
  });
  return [...units.values()];
}

export async function loadUnitSummaries(
  from: string,
  to: string,
  signal: AbortSignal
): Promise<UnitAttendanceSummary[]> {
  return mergeUnitSummaries(
    await readInChunks(from, to, (start, end) => reportsApi.getUnitSummary(start, end, signal))
  );
}

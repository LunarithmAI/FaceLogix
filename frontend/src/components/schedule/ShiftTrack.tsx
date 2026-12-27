import type { ReactNode } from 'react';
import type { ShiftSummary } from '@/types/shift';
import { translate as t } from '@/i18n';
import { formatDuration } from '@/utils/date';
import {
  formatClock,
  formatShiftHours,
  positionPercent,
  shiftWindow,
  type TimeWindow,
} from '@/utils/timeTrack';
import { DAY, foldOntoDay, type CoverageSegment } from './coverage';

type TrackShift = Pick<
  ShiftSummary,
  'start_time' | 'end_time' | 'late_grace_minutes' | 'early_departure_grace_minutes'
>;

const GRID_HOURS = [4, 8, 12, 16, 20];

function spanStyle(window: TimeWindow) {
  const left = positionPercent(window.start, DAY);
  return { left: `${left}%`, width: `${positionPercent(window.end, DAY) - left}%` };
}

function DayAxisRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="img" aria-label={label} className="relative h-7">
      <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
      {GRID_HOURS.map((hour) => (
        <div
          key={hour}
          className="absolute inset-y-0 w-px bg-border"
          style={{ left: `${positionPercent(hour * 60, DAY)}%` }}
        />
      ))}
      {children}
    </div>
  );
}

/**
 * Shift hours on a fixed 00:00 to 24:00 axis, so rows stay comparable. Overnight shifts wrap
 * to the start of the axis. The paler ends are the grace periods.
 */
export function ShiftTrack({ shift, muted = false }: { shift: TrackShift; muted?: boolean }) {
  const window = shiftWindow(shift);
  const lateUntil = Math.min(window.end, window.start + shift.late_grace_minutes);
  const earlyFrom = Math.max(lateUntil, window.end - shift.early_departure_grace_minutes);
  // Fold each part separately, because a grace period can itself cross midnight.
  const fold = (part: TimeWindow) =>
    part.end <= part.start
      ? []
      : part.start >= DAY.end
        ? [{ start: part.start - DAY.end, end: part.end - DAY.end }]
        : foldOntoDay(part);
  const parts = [
    { id: 'late', tone: 'bg-gray-200', windows: fold({ start: window.start, end: lateUntil }) },
    {
      id: 'core',
      tone: muted ? 'bg-gray-300' : 'bg-gray-700',
      windows: fold({ start: lateUntil, end: earlyFrom }),
    },
    { id: 'early', tone: 'bg-gray-200', windows: fold({ start: earlyFrom, end: window.end }) },
  ];

  return (
    <DayAxisRow
      label={t('{{hours}}, {{duration}}', {
        hours: formatShiftHours(shift),
        duration: formatDuration(window.end - window.start),
      })}
    >
      {foldOntoDay(window).map((piece) => (
        <div
          key={piece.start}
          className="absolute inset-y-0.5 rounded border border-gray-400"
          style={spanStyle(piece)}
        />
      ))}
      {parts.flatMap((part) =>
        part.windows.map((piece) => (
          <div
            key={`${part.id}-${piece.start}`}
            className={`absolute inset-y-1 ${part.tone}`}
            style={spanStyle(piece)}
          />
        ))
      )}
    </DayAxisRow>
  );
}

const coverageTones = ['bg-surface', 'bg-gray-200', 'bg-gray-400', 'bg-gray-600'];

export function CoverageTrack({
  segments,
  label,
}: {
  segments: CoverageSegment[];
  label: string;
}) {
  return (
    <DayAxisRow label={label}>
      {segments
        .filter((segment) => segment.count > 0)
        .map((segment) => (
          <div
            key={segment.start}
            title={`${formatClock(segment.start)}–${formatClock(segment.end)}: ${segment.count}`}
            className={`absolute inset-y-1 ${coverageTones[Math.min(3, segment.count)]}`}
            style={spanStyle(segment)}
          />
        ))}
    </DayAxisRow>
  );
}

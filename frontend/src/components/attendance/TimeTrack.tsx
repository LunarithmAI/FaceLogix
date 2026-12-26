import { formatClock, positionPercent, type TimeWindow } from '@/utils/timeTrack';

export type TrackTone = 'on_time' | 'late' | 'neutral';

export interface TrackMark {
  id: string;
  minute: number;
  tone: TrackTone;
  /** Shown on hover and read by assistive technology, e.g. "Amara Okafor 08:31". */
  label: string;
}

const toneStyles: Record<TrackTone, string> = {
  on_time: 'bg-green-600',
  late: 'bg-yellow-500',
  neutral: 'bg-gray-400',
};

function axisTicks(domain: TimeWindow): number[] {
  const hours = (domain.end - domain.start) / 60;
  const step = hours > 18 ? 4 : hours > 9 ? 2 : 1;
  const ticks: number[] = [];
  for (let hour = Math.ceil(domain.start / 60 / step) * step; hour * 60 <= domain.end; hour += step) {
    ticks.push(hour * 60);
  }
  return ticks;
}

/** Hour labels for a stack of TimeTrack rows that share one domain. */
export function TimeAxis({ domain, now }: { domain: TimeWindow; now?: number }) {
  const nowVisible = now !== undefined && now >= domain.start && now <= domain.end;
  return (
    <div className="relative h-5 text-xs tabular-nums text-gray-500" aria-hidden="true">
      {axisTicks(domain).map((tick, index) => {
        const left = positionPercent(tick, domain);
        const hidden = nowVisible && Math.abs(left - positionPercent(now, domain)) < 5;
        return hidden ? null : (
          <span key={tick} className={`absolute -translate-x-1/2 ${index % 2 === 1 ? 'max-sm:hidden' : ''}`} style={{ left: `${left}%` }}>
            {formatClock(tick)}
          </span>
        );
      })}
      {nowVisible && (
        <span
          className="absolute -translate-x-1/2 font-semibold text-primary-700"
          style={{ left: `${positionPercent(now, domain)}%` }}
        >
          {formatClock(now)}
        </span>
      )}
    </div>
  );
}

interface TimeTrackProps {
  domain: TimeWindow;
  /** Scheduled hours, drawn as the pale band. */
  window?: TimeWindow;
  /** Hours actually worked, drawn as a solid bar inside the band. */
  worked?: TimeWindow & { tone: TrackTone };
  /** Individual events, drawn as ticks. */
  marks?: TrackMark[];
  now?: number;
  /** Text alternative for the whole row. */
  label: string;
  size?: 'sm' | 'lg';
}

/** One row of the day: when someone was due, against when they were actually there. */
export function TimeTrack({
  domain,
  window,
  worked,
  marks = [],
  now,
  label,
  size = 'sm',
}: TimeTrackProps) {
  const span = (value: TimeWindow) => {
    const left = positionPercent(value.start, domain);
    return { left: `${left}%`, width: `${positionPercent(value.end, domain) - left}%` };
  };
  return (
    <div role="img" aria-label={label} className={`relative ${size === 'lg' ? 'h-9' : 'h-5'}`}>
      <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
      {window !== undefined && (
        <div className="absolute inset-y-0 rounded-md bg-gray-100" style={span(window)} />
      )}
      {worked !== undefined && (
        <div
          className={`absolute inset-y-1 min-w-1 rounded-sm ${toneStyles[worked.tone]}`}
          style={span(worked)}
        />
      )}
      {marks.map((mark) => (
        <div
          key={mark.id}
          title={mark.label}
          className="group absolute inset-y-0 flex w-2.5 -translate-x-1/2 justify-center"
          style={{ left: `${positionPercent(mark.minute, domain)}%` }}
        >
          <span
            className={`my-1.5 w-[3px] rounded-full ring-1 ring-white group-hover:my-0 ${toneStyles[mark.tone]}`}
          />
        </div>
      ))}
      {now !== undefined && now >= domain.start && now <= domain.end && (
        <div
          className="absolute -inset-y-1.5 w-px bg-primary-600"
          style={{ left: `${positionPercent(now, domain)}%` }}
        />
      )}
    </div>
  );
}

export default TimeTrack;

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { formatDate } from '@/utils/date';

function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

interface ClockProps {
  className?: string;
  dateClassName?: string;
  dateFormat?: string;
}

/** Wall clock. The time is the hero of the kiosk and sign-in screens, and a quiet label elsewhere. */
export function Clock({
  className = '',
  dateClassName = '',
  dateFormat = 'EEEE, d MMMM',
}: ClockProps) {
  const now = useNow();
  return (
    <time dateTime={format(now, "yyyy-MM-dd'T'HH:mm")} className="contents">
      <span className={`tabular-nums ${className}`}>{format(now, 'HH:mm')}</span>
      <span className={`first-letter:uppercase ${dateClassName}`}>
        {formatDate(now.toISOString(), dateFormat)}
      </span>
    </time>
  );
}

export default Clock;

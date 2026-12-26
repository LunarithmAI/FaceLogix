import { BriefcaseIcon, SunIcon } from '@heroicons/react/20/solid';
import type { CalendarExceptionKind } from '@/services/calendar';

/** Always shown next to the kind's name; the shape carries the difference, not a colour. */
export function KindIcon({
  kind,
  className = '',
}: {
  kind: CalendarExceptionKind;
  className?: string;
}) {
  const Icon = kind === 'holiday' ? SunIcon : BriefcaseIcon;
  return <Icon className={`h-4 w-4 shrink-0 ${className}`} aria-hidden="true" />;
}

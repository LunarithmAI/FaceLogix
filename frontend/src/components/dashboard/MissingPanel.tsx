import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/ui/Loading';
import { EmptyState } from '@/components/ui/StateMessage';
import type { DailyAttendanceUser } from '@/types/attendance';
import type { Shift } from '@/types/shift';
import { translate as t } from '@/i18n';

interface MissingPanelProps {
  missing: DailyAttendanceUser[];
  dueLater: DailyAttendanceUser[];
  shiftsById: Map<string, Shift>;
  isPending: boolean;
  hasError: boolean;
}

function PersonRow({ person, shift }: { person: DailyAttendanceUser; shift: Shift | undefined }) {
  return (
    <li className="flex items-center justify-between gap-4 px-5 py-2.5">
      <div className="min-w-0">
        <p className="truncate font-medium">{person.user_name}</p>
        <p className="truncate text-sm text-gray-500">{person.unit_name ?? t('Unassigned')}</p>
      </div>
      {shift !== undefined && (
        <p className="shrink-0 text-sm tabular-nums text-gray-600">
          {t('Due {{time}}', { time: shift.start_time.slice(0, 5) })}
        </p>
      )}
    </li>
  );
}

export function MissingPanel({
  missing,
  dueLater,
  shiftsById,
  isPending,
  hasError,
}: MissingPanelProps) {
  const shiftOf = (person: DailyAttendanceUser) =>
    person.shift_id === null ? undefined : shiftsById.get(person.shift_id);
  const groups = [
    { label: t('Not checked in'), people: missing },
    { label: t('Due later'), people: dueLater },
  ].filter((group) => group.people.length > 0);

  return (
    <Card padding="none" className="flex flex-col overflow-hidden">
      <h2 className="border-b border-border px-5 py-4 font-semibold">{t('Who is not here')}</h2>
      {hasError ? (
        <EmptyState title={t('Roster unavailable')} />
      ) : isPending ? (
        <Loading className="py-16" text={t('Loading roster...')} />
      ) : groups.length === 0 ? (
        <EmptyState title={t('Everyone scheduled has checked in')} />
      ) : (
        <div className="max-h-80 overflow-y-auto" role="region" aria-label={t('Who is not here')} tabIndex={0}>
          {groups.map((group) => (
            <section key={group.label}>
              <h3 className="sticky top-0 flex justify-between border-b border-border bg-gray-50 px-5 py-2 text-sm font-medium text-gray-600">
                {group.label}
                <span className="tabular-nums">{group.people.length}</span>
              </h3>
              <ul className="divide-y divide-gray-100">
                {group.people.map((person) => (
                  <PersonRow key={person.user_id} person={person} shift={shiftOf(person)} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Card>
  );
}

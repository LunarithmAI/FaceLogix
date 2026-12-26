import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router';
import { CorrectionDialog, type CorrectableEvent } from '@/components/records/CorrectionDialog';
import { EventLogView } from '@/components/records/EventLogView';
import { ExportButton } from '@/components/records/ExportButton';
import { RosterView } from '@/components/records/RosterView';
import { isApiDate, shiftDay } from '@/components/records/format';
import { PageHeader } from '@/components/ui/PageHeader';
import { formatApiDate } from '@/utils/date';
import { translate as t } from '@/i18n';

const views = [
  { id: 'roster', label: 'Day roster' },
  { id: 'log', label: 'Event log' },
] as const;
type View = (typeof views)[number]['id'];

export function AttendancePage() {
  const [params, setParams] = useSearchParams();
  const [correcting, setCorrecting] = useState<CorrectableEvent | null>(null);
  const tabRefs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({});

  const dateParam = (key: string, fallback: string) => {
    const value = params.get(key);
    return isApiDate(value) ? value : fallback;
  };
  const today = formatApiDate(new Date());
  const view: View = params.get('view') === 'log' ? 'log' : 'roster';
  const day = dateParam('date', today);
  const from = dateParam('from', shiftDay(today, -7));
  const to = dateParam('to', today);
  const typeParam = params.get('type');
  const unitId = params.get('unit') ?? '';
  const shiftId = params.get('shift') ?? '';

  /** Empty values drop out of the URL; any filter change returns the log to its first page. */
  const update = (changes: Record<string, string>) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('page');
        Object.entries(changes).forEach(([key, value]) => {
          if (value === '') next.delete(key);
          else next.set(key, value);
        });
        return next;
      },
      { replace: true }
    );
  };
  const selectView = (next: View) => update({ view: next === 'roster' ? '' : next });

  const handleTabKey = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const next: View = view === 'roster' ? 'log' : 'roster';
    selectView(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('Attendance')}
        actions={
          view === 'roster' ? (
            <ExportButton
              fromDate={day}
              toDate={day}
              filePrefix="attendance"
              label={t('Export this day')}
            />
          ) : (
            <ExportButton
              fromDate={from}
              toDate={to}
              filePrefix="attendance"
              disabled={from > to}
            />
          )
        }
      />

      <div
        role="tablist"
        aria-label={t('Attendance')}
        className="flex gap-6 border-b border-border"
        onKeyDown={handleTabKey}
      >
        {views.map((item) => (
          <button
            key={item.id}
            ref={(node) => {
              tabRefs.current[item.id] = node;
            }}
            type="button"
            role="tab"
            id={`attendance-tab-${item.id}`}
            aria-selected={view === item.id}
            aria-controls="attendance-panel"
            tabIndex={view === item.id ? 0 : -1}
            onClick={() => selectView(item.id)}
            className={`-mb-px min-h-11 border-b-2 font-medium ${
              view === item.id
                ? 'border-primary-600 text-primary-700'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            {t(item.label)}
          </button>
        ))}
      </div>

      <div id="attendance-panel" role="tabpanel" aria-labelledby={`attendance-tab-${view}`}>
        {view === 'roster' ? (
          <RosterView
            day={day}
            unitId={unitId}
            shiftId={shiftId}
            onChange={update}
            onShowUnmatched={(status) =>
              update({ view: 'log', from: day, to: day, status, type: '' })
            }
            onCorrect={setCorrecting}
          />
        ) : (
          <EventLogView
            filters={{
              from,
              to,
              type: typeParam === 'check_in' || typeParam === 'check_out' ? typeParam : '',
              status: params.get('status') ?? '',
              unitId,
              shiftId,
              page: Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1),
            }}
            onChange={update}
            onCorrect={setCorrecting}
          />
        )}
      </div>

      <CorrectionDialog event={correcting} onClose={() => setCorrecting(null)} />
    </div>
  );
}

export default AttendancePage;

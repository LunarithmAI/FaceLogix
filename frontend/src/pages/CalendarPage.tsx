import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRightIcon, PlusIcon } from '@heroicons/react/24/outline';
import { ExceptionForm } from '@/components/schedule/ExceptionForm';
import { ExceptionList } from '@/components/schedule/ExceptionList';
import { MonthGrid } from '@/components/schedule/MonthGrid';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/ui/Loading';
import { ConfirmModal, Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/StateMessage';
import { calendarApi } from '@/services/calendar';
import type { CalendarException } from '@/services/calendar';
import { shiftsApi } from '@/services/shifts';
import { unitsApi } from '@/services/units';
import { useAuthStore } from '@/stores/authStore';
import { ADMIN_ROLES } from '@/types/roles';
import { translate as t } from '@/i18n';
import { formatApiDate, formatDisplayDate } from '@/utils/date';

type Editor = { date: string } | { exception: CalendarException };

function parseDay(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function CalendarPage() {
  const queryClient = useQueryClient();
  const session = useAuthStore((state) => state.session);
  const isAdmin = session?.kind === 'user' && ADMIN_ROLES.includes(session.user.role);
  const [focusDate, setFocusDate] = useState(() => new Date());
  const [highlightDate, setHighlightDate] = useState<string | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CalendarException | null>(null);
  const exceptionsQuery = useQuery({
    queryKey: ['calendar-exceptions'],
    queryFn: ({ signal }) => calendarApi.list(undefined, undefined, signal),
  });
  const unitsQuery = useQuery({
    queryKey: ['units', 'active'],
    queryFn: ({ signal }) => unitsApi.list(false, signal),
  });
  const shiftsQuery = useQuery({
    queryKey: ['shifts', 'active'],
    queryFn: ({ signal }) => shiftsApi.list(false, signal),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => calendarApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['calendar-exceptions'] }),
    onSettled: () => setPendingDelete(null),
  });

  const units = unitsQuery.data ?? [];
  const unitNames = new Map(units.map((unit) => [unit.id, unit.name]));
  const exceptions = exceptionsQuery.data ?? [];
  const today = formatApiDate();
  const upcoming = exceptions.filter((item) => item.exception_date >= today);
  const past = exceptions.filter((item) => item.exception_date < today).reverse();
  const shiftWeekdays =
    shiftsQuery.data === undefined || shiftsQuery.data.length === 0
      ? undefined
      : new Set(shiftsQuery.data.flatMap((shift) => shift.scheduled_weekdays));

  const showExceptionDay = (exception: CalendarException) => {
    setFocusDate(parseDay(exception.exception_date));
    setHighlightDate(exception.exception_date);
  };
  const startAdding = (date: string) => setEditor({ date });
  const askToDelete = (exception: CalendarException) => {
    deleteMutation.reset();
    setEditor(null);
    setPendingDelete(exception);
  };
  const listProps = {
    unitNames,
    canEdit: isAdmin,
    onShow: showExceptionDay,
    onEdit: (exception: CalendarException) => setEditor({ exception }),
    onDelete: askToDelete,
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('Calendar')}
        description={t('Holidays and extra working days that replace the regular shift weekdays.')}
        actions={
          isAdmin ? (
            <Button
              type="button"
              leftIcon={<PlusIcon className="h-5 w-5" aria-hidden="true" />}
              onClick={() => startAdding(formatApiDate(focusDate))}
            >
              {t('Add exception')}
            </Button>
          ) : undefined
        }
      />

      {deleteMutation.error !== null && <Alert>{t(deleteMutation.error.message)}</Alert>}

      {exceptionsQuery.isPending ? (
        <Card>
          <Loading className="py-16" text={t('Loading calendar exceptions...')} />
        </Card>
      ) : exceptionsQuery.error !== null ? (
        <Card>
          <ErrorState
            message={t(exceptionsQuery.error.message)}
            onRetry={() => void exceptionsQuery.refetch()}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_24rem] 2xl:grid-cols-[minmax(0,1fr)_27rem]">
          <MonthGrid
            focusDate={focusDate}
            highlightDate={highlightDate}
            onFocusDateChange={setFocusDate}
            exceptions={exceptions}
            unitNames={unitNames}
            shiftWeekdays={shiftWeekdays}
            canEdit={isAdmin}
            onAdd={startAdding}
            onEdit={(exception) => setEditor({ exception })}
          />
          <Card padding="none" className="overflow-hidden">
            <h2 className="border-b border-border px-5 py-4 font-semibold">{t('Upcoming')}</h2>
            {upcoming.length === 0 ? (
              <EmptyState
                title={t('No upcoming exceptions')}
                description={
                  isAdmin
                    ? t('Select a day in the calendar to add a holiday or an extra working day.')
                    : t('Shifts run on their regular weekdays.')
                }
              />
            ) : (
              <ExceptionList exceptions={upcoming} {...listProps} />
            )}
            {past.length > 0 && (
              <details className="group border-t border-border">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-offset-[-2px]">
                  <ChevronRightIcon
                    className="h-4 w-4 transition-transform group-open:rotate-90"
                    aria-hidden="true"
                  />
                  {t('Past exceptions ({{count}})', { count: past.length })}
                </summary>
                <ExceptionList exceptions={past} {...listProps} />
              </details>
            )}
          </Card>
        </div>
      )}

      <Modal
        isOpen={editor !== null}
        onClose={() => setEditor(null)}
        title={editor !== null && 'exception' in editor ? t('Edit exception') : t('Add exception')}
        size="lg"
      >
        {editor !== null && (
          <ExceptionForm
            date={'date' in editor ? editor.date : editor.exception.exception_date}
            exception={'exception' in editor ? editor.exception : undefined}
            units={units}
            onSaved={(saved) => {
              showExceptionDay(saved);
              setEditor(null);
            }}
            onDelete={askToDelete}
            onClose={() => setEditor(null)}
          />
        )}
      </Modal>

      <ConfirmModal
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete !== null) deleteMutation.mutate(pendingDelete.id);
        }}
        title={t('Delete exception')}
        message={t('Delete {{name}} on {{date}}? This action cannot be undone.', {
          name: pendingDelete?.name,
          date: pendingDelete === null ? '' : formatDisplayDate(pendingDelete.exception_date),
        })}
        confirmText={t('Delete')}
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

export default CalendarPage;

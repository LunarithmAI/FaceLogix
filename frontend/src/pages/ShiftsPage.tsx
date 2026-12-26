import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { EllipsisHorizontalIcon, PlusIcon } from '@heroicons/react/24/outline';
import { TimeAxis } from '@/components/attendance/TimeTrack';
import { AssignShiftPanel } from '@/components/schedule/AssignShiftPanel';
import { DAY } from '@/components/schedule/coverage';
import { ShiftForm } from '@/components/schedule/ShiftForm';
import { ShiftTrack } from '@/components/schedule/ShiftTrack';
import { usePeople } from '@/components/schedule/usePeople';
import { WeekCoverage } from '@/components/schedule/WeekCoverage';
import { WeekdayStrip } from '@/components/schedule/WeekdayStrip';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DisclosureMenu, disclosureMenuItemClass } from '@/components/ui/DisclosureMenu';
import { Loading } from '@/components/ui/Loading';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/StateMessage';
import { Table, TableBody, TableHead, Td, Th, Tr } from '@/components/ui/Table';
import { shiftsApi } from '@/services/shifts';
import { unitsApi } from '@/services/units';
import { useAuthStore } from '@/stores/authStore';
import { ADMIN_ROLES } from '@/types/roles';
import type { Shift } from '@/types/shift';
import { translate as t } from '@/i18n';
import { formatDuration } from '@/utils/date';
import { formatShiftHours, shiftWindow } from '@/utils/timeTrack';

type Editor = { mode: 'add' } | { mode: 'edit' | 'duplicate'; shift: Shift };

const editorTitles: Record<Editor['mode'], string> = {
  add: 'Add shift',
  edit: 'Edit shift',
  duplicate: 'Duplicate shift',
};

export function ShiftsPage() {
  const queryClient = useQueryClient();
  const session = useAuthStore((state) => state.session);
  const isAdmin = session?.kind === 'user' && ADMIN_ROLES.includes(session.user.role);
  const [editor, setEditor] = useState<Editor | null>(null);
  const shiftsQuery = useQuery({
    queryKey: ['shifts', isAdmin ? 'all' : 'active'],
    queryFn: ({ signal }) => shiftsApi.list(isAdmin, signal),
  });
  const unitsQuery = useQuery({
    queryKey: ['units', 'active'],
    queryFn: ({ signal }) => unitsApi.list(false, signal),
    enabled: isAdmin,
  });
  const peopleQuery = usePeople();
  const archiveMutation = useMutation({
    mutationFn: (shift: Shift) => shiftsApi.update(shift.id, { is_active: !shift.is_active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shifts'] }),
  });

  const openEditor = (next: Editor) => {
    archiveMutation.reset();
    setEditor(next);
  };
  const shifts = [...(shiftsQuery.data ?? [])].sort(
    (a, b) =>
      Number(b.is_active) - Number(a.is_active) || a.start_time.localeCompare(b.start_time)
  );
  const headcount = (shiftId: string) =>
    peopleQuery.data?.filter((person) => person.current_shift?.id === shiftId).length;
  const addButton = (
    <Button
      type="button"
      leftIcon={<PlusIcon className="h-5 w-5" aria-hidden="true" />}
      onClick={() => openEditor({ mode: 'add' })}
    >
      {t('Add shift')}
    </Button>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('Shifts')}
        description={t('When people are due, how much grace they get, and which days each shift runs.')}
        actions={isAdmin && shifts.length > 0 ? addButton : undefined}
      />

      {archiveMutation.error !== null && (
        <Alert>{`${archiveMutation.variables.name}: ${t(archiveMutation.error.message)}`}</Alert>
      )}
      {unitsQuery.error !== null && <Alert>{t(unitsQuery.error.message)}</Alert>}
      {peopleQuery.error !== null && (
        <Alert variant="warning">{t('Headcounts could not be loaded.')}</Alert>
      )}

      <Card padding="none" className="overflow-hidden">
        {shiftsQuery.isPending ? (
          <Loading className="py-16" text={t('Loading shifts...')} />
        ) : shiftsQuery.error !== null ? (
          <ErrorState
            message={t(shiftsQuery.error.message)}
            onRetry={() => void shiftsQuery.refetch()}
          />
        ) : shifts.length === 0 ? (
          <EmptyState
            title={t('No shifts yet')}
            description={
              isAdmin
                ? t('Add the hours people work. Check-ins are marked late or on time against them.')
                : t('An administrator has not added any shifts.')
            }
            action={isAdmin ? addButton : undefined}
          />
        ) : (
          <Table label={t('Shifts')}>
            <TableHead>
              <Th>{t('Shift')}</Th>
              <Th>{t('Hours')}</Th>
              {/* Positioned cells keep their hidden labels inside the table's scroll region. */}
              <Th className="relative w-full min-w-[28rem] !px-8">
                <span className="sr-only">{t('Hours on a 24-hour axis')}</span>
                <TimeAxis domain={DAY} />
              </Th>
              <Th>{t('Weekdays')}</Th>
              <Th align="right">{t('Late grace')}</Th>
              <Th align="right">{t('Early grace')}</Th>
              <Th align="right">{t('People')}</Th>
              {isAdmin && <Th>{t('Status')}</Th>}
              {isAdmin && (
                <Th align="right" className="relative">
                  <span className="sr-only">{t('Actions')}</span>
                </Th>
              )}
            </TableHead>
            <TableBody>
              {shifts.map((shift) => {
                const window = shiftWindow(shift);
                return (
                  <Tr key={shift.id}>
                    <Td className="whitespace-nowrap font-medium text-gray-900">{shift.name}</Td>
                    <Td className="whitespace-nowrap">
                      <span className="block font-medium text-gray-900">
                        {formatShiftHours(shift)}
                      </span>
                      <span className="text-gray-500">
                        {formatDuration(window.end - window.start)}
                        {window.end > DAY.end && `, ${t('overnight')}`}
                      </span>
                    </Td>
                    <Td className="!px-8">
                      <ShiftTrack shift={shift} muted={!shift.is_active} />
                    </Td>
                    <Td>
                      <WeekdayStrip days={shift.scheduled_weekdays} />
                    </Td>
                    <Td align="right" className="whitespace-nowrap">
                      {formatDuration(shift.late_grace_minutes)}
                    </Td>
                    <Td align="right" className="whitespace-nowrap">
                      {formatDuration(shift.early_departure_grace_minutes)}
                    </Td>
                    <Td align="right">{headcount(shift.id) ?? '–'}</Td>
                    {isAdmin && (
                      <Td>
                        <Badge variant={shift.is_active ? 'success' : 'default'} dot>
                          {shift.is_active ? t('Active') : t('Archived')}
                        </Badge>
                      </Td>
                    )}
                    {isAdmin && (
                      <Td align="right">
                        <DisclosureMenu
                          label={t('Actions for {{name}}', { name: shift.name })}
                          trigger={
                            <EllipsisHorizontalIcon className="mx-auto h-5 w-5" aria-hidden="true" />
                          }
                          triggerClassName="text-gray-600 hover:bg-gray-100"
                        >
                          {(close) => (
                            <>
                              <button
                                type="button"
                                role="menuitem"
                                className={disclosureMenuItemClass}
                                onClick={() => {
                                  close();
                                  openEditor({ mode: 'edit', shift });
                                }}
                              >
                                {t('Edit')}
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                className={disclosureMenuItemClass}
                                onClick={() => {
                                  close();
                                  openEditor({ mode: 'duplicate', shift });
                                }}
                              >
                                {t('Duplicate')}
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                className={disclosureMenuItemClass}
                                onClick={() => {
                                  close();
                                  archiveMutation.mutate(shift);
                                }}
                              >
                                {shift.is_active ? t('Archive') : t('Restore')}
                              </button>
                            </>
                          )}
                        </DisclosureMenu>
                      </Td>
                    )}
                  </Tr>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {shifts.length > 0 && (
        <div className={`grid grid-cols-1 gap-5 ${isAdmin ? 'xl:grid-cols-3' : ''}`}>
          <div className={isAdmin ? 'xl:col-span-2' : ''}>
            <WeekCoverage shifts={shifts} />
          </div>
          {isAdmin && (
            <AssignShiftPanel
              units={unitsQuery.data ?? []}
              shifts={shifts}
              people={peopleQuery.data}
            />
          )}
        </div>
      )}

      <Modal
        isOpen={editor !== null}
        onClose={() => setEditor(null)}
        title={editor === null ? '' : t(editorTitles[editor.mode])}
        size="xl"
      >
        {editor !== null && (
          <ShiftForm
            source={editor.mode === 'add' ? undefined : editor.shift}
            shiftId={editor.mode === 'edit' ? editor.shift.id : undefined}
            timingLocked={editor.mode === 'edit' && (headcount(editor.shift.id) ?? 0) > 0}
            onClose={() => setEditor(null)}
          />
        )}
      </Modal>
    </div>
  );
}

export default ShiftsPage;

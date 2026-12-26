import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PlusIcon } from '@heroicons/react/24/outline';
import { shiftMix } from '@/components/schedule/people';
import { UnitForm } from '@/components/schedule/UnitForm';
import { UnitPanel } from '@/components/schedule/UnitPanel';
import { usePeople } from '@/components/schedule/usePeople';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/ui/Loading';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/StateMessage';
import { Table, TableBody, TableHead, Td, Th, Tr } from '@/components/ui/Table';
import { unitsApi } from '@/services/units';
import { useAuthStore } from '@/stores/authStore';
import { ADMIN_ROLES } from '@/types/roles';
import type { Unit } from '@/types/unit';
import { translate as t } from '@/i18n';

export function UnitsPage() {
  const session = useAuthStore((state) => state.session);
  const isAdmin = session?.kind === 'user' && ADMIN_ROLES.includes(session.user.role);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editor, setEditor] = useState<'add' | 'edit' | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const unitsQuery = useQuery({
    queryKey: ['units', isAdmin ? 'all' : 'active'],
    queryFn: ({ signal }) => unitsApi.list(isAdmin, signal),
  });
  const peopleQuery = usePeople();

  const units = [...(unitsQuery.data ?? [])].sort(
    (a, b) => Number(b.is_active) - Number(a.is_active) || a.name.localeCompare(b.name)
  );
  const selected = units.find((unit) => unit.id === selectedId) ?? units[0];
  const people = peopleQuery.data;
  const peopleIn = (unit: Unit) =>
    (people ?? []).filter((person) => person.current_unit?.id === unit.id);
  const managersOf = (unit: Unit) =>
    (people ?? []).filter((person) => person.managed_units.some((item) => item.id === unit.id));

  const select = (unit: Unit) => {
    setSelectedId(unit.id);
    // Below xl the details sit under the table, possibly off screen.
    if (window.matchMedia('(max-width: 79.99rem)').matches) {
      requestAnimationFrame(() => panelRef.current?.scrollIntoView({ block: 'start' }));
    }
  };
  const addButton = (
    <Button
      type="button"
      leftIcon={<PlusIcon className="h-5 w-5" aria-hidden="true" />}
      onClick={() => setEditor('add')}
    >
      {t('Add unit')}
    </Button>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('Units')}
        description={t('Departments and classes, used for manager access, shifts and reports.')}
        actions={isAdmin && units.length > 0 ? addButton : undefined}
      />

      {unitsQuery.isPending ? (
        <Card>
          <Loading className="py-16" text={t('Loading units...')} />
        </Card>
      ) : unitsQuery.error !== null ? (
        <Card>
          <ErrorState
            message={t(unitsQuery.error.message)}
            onRetry={() => void unitsQuery.refetch()}
          />
        </Card>
      ) : selected === undefined ? (
        <Card>
          <EmptyState
            title={isAdmin ? t('No units yet') : t('You do not manage any units')}
            description={
              isAdmin
                ? t('Add a department or class, then assign people to it.')
                : t('An administrator can add units to your account.')
            }
            action={isAdmin ? addButton : undefined}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
          <Card padding="none" className="overflow-hidden xl:col-span-2">
            <Table label={t('Units')}>
              <TableHead>
                <Th>{t('Name')}</Th>
                <Th>{t('Kind')}</Th>
                <Th>{t('Shifts today')}</Th>
                {isAdmin && <Th>{t('Managed by')}</Th>}
                <Th align="right">{t('People')}</Th>
                {isAdmin && <Th>{t('Status')}</Th>}
              </TableHead>
              <TableBody>
                {units.map((unit) => {
                  const members = peopleIn(unit);
                  const isSelected = unit.id === selected.id;
                  return (
                    <Tr
                      key={unit.id}
                      onClick={() => select(unit)}
                      className={`cursor-pointer ${isSelected ? 'bg-primary-50 hover:bg-primary-50' : ''}`}
                    >
                      <Td className="whitespace-nowrap">
                        {/* Keyboard and pointer activation both bubble to the row. */}
                        <button
                          type="button"
                          aria-current={isSelected ? 'true' : undefined}
                          className={`min-h-6 rounded text-left font-medium pointer-coarse:min-h-11 ${
                            isSelected ? 'text-primary-800' : 'text-gray-900'
                          }`}
                        >
                          {unit.name}
                        </button>
                      </Td>
                      <Td className="whitespace-nowrap">
                        {t(unit.kind === 'department' ? 'Department' : 'Class')}
                      </Td>
                      <Td>
                        {members.length === 0
                          ? '–'
                          : shiftMix(members)
                              .map((group) => group.name)
                              .join(', ')}
                      </Td>
                      {isAdmin && (
                        <Td>
                          {managersOf(unit)
                            .map((manager) => manager.name)
                            .join(', ') || '–'}
                        </Td>
                      )}
                      <Td align="right" className="text-gray-900">
                        {people === undefined ? '–' : members.length}
                      </Td>
                      {isAdmin && (
                        <Td>
                          <Badge variant={unit.is_active ? 'success' : 'default'} dot>
                            {unit.is_active ? t('Active') : t('Archived')}
                          </Badge>
                        </Td>
                      )}
                    </Tr>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
          <div ref={panelRef} className="scroll-mt-20">
            <UnitPanel
              key={selected.id}
              unit={selected}
              canEdit={isAdmin}
              people={peopleIn(selected)}
              managers={managersOf(selected)}
              peopleState={
                people !== undefined ? 'ready' : peopleQuery.error !== null ? 'error' : 'pending'
              }
              onEdit={() => setEditor('edit')}
            />
          </div>
        </div>
      )}

      <Modal
        isOpen={editor !== null}
        onClose={() => setEditor(null)}
        title={editor === 'edit' ? t('Edit unit') : t('Add unit')}
      >
        <UnitForm
          unit={editor === 'edit' ? selected : undefined}
          kindLocked={
            editor === 'edit' && selected !== undefined && peopleIn(selected).length > 0
          }
          onSaved={(unit) => {
            setSelectedId(unit.id);
            setEditor(null);
          }}
          onClose={() => setEditor(null)}
        />
      </Modal>
    </div>
  );
}

export default UnitsPage;

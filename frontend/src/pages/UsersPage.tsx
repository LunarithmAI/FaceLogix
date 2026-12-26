import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { ArrowUpTrayIcon, MagnifyingGlassIcon, PlusIcon } from '@heroicons/react/24/outline';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/ui/Loading';
import { Modal, ModalFooter } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { EmptyState, ErrorState } from '@/components/ui/StateMessage';
import { UserTable } from '@/components/admin/UserTable';
import { UserForm } from '@/components/admin/UserForm';
import { EnrollmentModal } from '@/components/admin/EnrollmentModal';
import { UserImportModal } from '@/components/admin/UserImportModal';
import { UserAssignmentsPanel } from '@/components/admin/UserAssignmentsPanel';
import { reportsApi } from '@/services/reports';
import { usersApi } from '@/services/users';
import { shiftsApi } from '@/services/shifts';
import { unitsApi } from '@/services/units';
import type { User, CreateUserRequest, UpdateUserRequest, UserListParams } from '@/types/user';
import { queryClient, queryKeys } from '@/lib/queryClient';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useAuthStore } from '@/stores/authStore';
import { ADMIN_ROLES } from '@/types/roles';
import { translate as t } from '@/i18n';

const PAGE_SIZE = 25;
const API_MAX_PAGE_SIZE = 100;

const VIEWS = [
  { id: 'active', label: 'Active' },
  { id: 'not-enrolled', label: 'Not enrolled' },
  { id: 'inactive', label: 'Inactive' },
  { id: 'all', label: 'All' },
] as const;
type View = (typeof VIEWS)[number]['id'];

type Dialog = 'form' | 'assign' | 'enroll' | 'deactivate' | 'import';

/** The list endpoint cannot filter by enrollment, so read every active person and filter here. */
async function listNotEnrolled(filters: UserListParams, signal: AbortSignal): Promise<User[]> {
  const listPage = (page: number) =>
    usersApi.list({ ...filters, is_active: true, page, page_size: API_MAX_PAGE_SIZE }, signal);
  const first = await listPage(1);
  const rest = await Promise.all(
    Array.from({ length: first.pages - 1 }, (_, index) => listPage(index + 2))
  );
  return [first, ...rest].flatMap((page) => page.items).filter((user) => user.enrolled_at === null);
}

async function refreshUsers() {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['users'] }),
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
  ]);
}

export function UsersPage() {
  const session = useAuthStore((state) => state.session);
  const currentUser = session?.kind === 'user' ? session.user : null;
  const canManageElevatedUsers = currentUser !== null && ADMIN_ROLES.includes(currentUser.role);

  const [params, setParams] = useSearchParams();
  const view: View = VIEWS.find((option) => option.id === params.get('view'))?.id ?? 'active';
  const unitId = params.get('unit') ?? '';
  const shiftId = params.get('shift') ?? '';
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim());

  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  /** Changing a filter always goes back to the first page. */
  const updateParams = (changes: Partial<Record<'view' | 'unit' | 'shift' | 'page', string>>) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('page');
        for (const [key, value] of Object.entries(changes)) {
          if (value === '') next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { replace: true }
    );
  };

  const filters: UserListParams = {
    search: debouncedSearch || undefined,
    unit_id: unitId || undefined,
    shift_id: shiftId || undefined,
  };
  const listParams: UserListParams = {
    ...filters,
    is_active: view === 'all' ? undefined : view === 'active',
    page,
    page_size: PAGE_SIZE,
  };
  const listQuery = useQuery({
    queryKey: queryKeys.users(listParams),
    queryFn: ({ signal }) => usersApi.list(listParams, signal),
    enabled: view !== 'not-enrolled',
    placeholderData: keepPreviousData,
  });
  const notEnrolledQuery = useQuery({
    queryKey: ['users', 'not-enrolled', filters],
    queryFn: ({ signal }) => listNotEnrolled(filters, signal),
    enabled: view === 'not-enrolled',
    placeholderData: keepPreviousData,
  });
  const statsQuery = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: ({ signal }) => reportsApi.getDashboardStats(signal),
  });
  const unitsQuery = useQuery({
    queryKey: ['units', 'active'],
    queryFn: ({ signal }) => unitsApi.list(false, signal),
  });
  const shiftsQuery = useQuery({
    queryKey: ['shifts', 'active'],
    queryFn: ({ signal }) => shiftsApi.list(false, signal),
  });
  const units = unitsQuery.data ?? [];
  const shifts = shiftsQuery.data ?? [];

  const activeQuery = view === 'not-enrolled' ? notEnrolledQuery : listQuery;
  const notEnrolled = notEnrolledQuery.data ?? [];
  const result =
    view === 'not-enrolled'
      ? notEnrolledQuery.data && {
          items: notEnrolled.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
          total: notEnrolled.length,
          pages: Math.max(1, Math.ceil(notEnrolled.length / PAGE_SIZE)),
        }
      : listQuery.data;
  const lastPage = activeQuery.isPlaceholderData ? undefined : result?.pages;

  // Deactivating or enrolling the last person on a page would otherwise leave it empty.
  useEffect(() => {
    if (lastPage !== undefined && page > lastPage) {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set('page', String(lastPage));
          return next;
        },
        { replace: true }
      );
    }
  }, [lastPage, page, setParams]);

  const saveMutation = useMutation({
    mutationFn: async (input: {
      user: User | null;
      data: CreateUserRequest | UpdateUserRequest;
      managedUnitIds?: string[];
    }) => {
      const saved =
        input.user === null
          ? await usersApi.create(input.data as CreateUserRequest)
          : Object.keys(input.data).length > 0
            ? await usersApi.update(input.user.id, input.data as UpdateUserRequest)
            : input.user;
      if (input.managedUnitIds !== undefined) {
        try {
          await usersApi.setManagedUnits(saved.id, input.managedUnitIds);
        } catch (error) {
          // The person is already saved, so trying again must edit them instead of adding a copy.
          setSelectedUser(saved);
          throw error;
        }
      }
      return saved;
    },
    onSettled: refreshUsers,
  });
  const deactivateMutation = useMutation({
    mutationFn: (user: User) => usersApi.delete(user.id),
    onSettled: refreshUsers,
    onSuccess: (_, user) => {
      setDialog(null);
      setNotice(t('Deactivated {{name}}', { name: user.name }));
    },
  });

  const openDialog = (next: Dialog, user: User | null = null) => {
    setNotice(null);
    deactivateMutation.reset();
    setSelectedUser(user);
    setDialog(next);
  };
  const closeDialog = () => setDialog(null);

  const handleFormSubmit = async (
    data: CreateUserRequest | UpdateUserRequest,
    managedUnitIds?: string[]
  ) => {
    const isNew = selectedUser === null;
    const saved = await saveMutation.mutateAsync({ user: selectedUser, data, managedUnitIds });
    setDialog(null);
    setNotice(t(isNew ? 'Added {{name}}' : 'Saved details for {{name}}', { name: saved.name }));
  };

  const hasFilters = search !== '' || unitId !== '' || shiftId !== '';
  const clearFilters = () => {
    setSearch('');
    updateParams({ unit: '', shift: '' });
  };
  // The dashboard figure covers everyone in scope, so it only fits while nothing is filtered.
  const notEnrolledCount =
    view === 'not-enrolled' && !notEnrolledQuery.isPlaceholderData
      ? notEnrolledQuery.data?.length
      : hasFilters
        ? undefined
        : statsQuery.data?.pending_enrollments;
  const nextToEnroll =
    view === 'not-enrolled'
      ? (notEnrolled.find(
          (user) =>
            user.id !== selectedUser?.id && (canManageElevatedUsers || user.role === 'member')
        ) ?? null)
      : null;

  const renderEmpty = () => {
    if (hasFilters) {
      return (
        <EmptyState
          title={t('Nobody matches these filters')}
          description={
            view === 'all' ? undefined : t('They may be in another list. Try All, or clear the filters.')
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {view !== 'all' && (
                <Button variant="secondary" onClick={() => updateParams({ view: 'all' })}>
                  {t('Search all users')}
                </Button>
              )}
              <Button variant="secondary" onClick={clearFilters}>
                {t('Clear filters')}
              </Button>
            </div>
          }
        />
      );
    }
    if (view === 'not-enrolled') {
      return (
        <EmptyState
          title={t('Everyone active is enrolled')}
          description={t('People added without face photos will appear here.')}
        />
      );
    }
    if (view === 'inactive') {
      return (
        <EmptyState
          title={t('No inactive users')}
          description={
            canManageElevatedUsers
              ? t('People you deactivate are kept here and can be activated again.')
              : t('Deactivated people leave their unit, so only administrators can find them.')
          }
        />
      );
    }
    return (
      <EmptyState
        title={t('No users yet')}
        description={t('Add people one at a time, or import a ZIP with their details and photos.')}
        action={<Button onClick={() => openDialog('form')}>{t('Add user')}</Button>}
      />
    );
  };

  return (
    <>
      <div className="space-y-5">
        <PageHeader
          title={t('Users')}
          actions={
            <>
              <Button
                variant="secondary"
                leftIcon={<ArrowUpTrayIcon className="h-5 w-5" aria-hidden="true" />}
                onClick={() => openDialog('import')}
              >
                {t('Import people')}
              </Button>
              <Button
                leftIcon={<PlusIcon className="h-5 w-5" aria-hidden="true" />}
                onClick={() => openDialog('form')}
              >
                {t('Add user')}
              </Button>
            </>
          }
        />

        {notice !== null && <Alert variant="success">{notice}</Alert>}

        <Card padding="none" className="overflow-hidden">
          <div
            role="group"
            aria-label={t('Show')}
            className="flex gap-6 overflow-x-auto border-b border-border px-5"
          >
            {VIEWS.map((option) => {
              const isSelected = option.id === view;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateParams({ view: option.id === 'active' ? '' : option.id })}
                  className={`flex min-h-12 shrink-0 items-center gap-2 border-b-2 pt-0.5 text-sm font-medium focus-visible:outline-offset-[-2px] ${
                    isSelected
                      ? 'border-primary-600 text-primary-700'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {t(option.label)}
                  {option.id === 'not-enrolled' &&
                    notEnrolledCount !== undefined &&
                    notEnrolledCount > 0 && (
                      <span className="rounded-md bg-yellow-50 px-1.5 py-0.5 text-xs tabular-nums text-yellow-700">
                        {notEnrolledCount}
                      </span>
                    )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 border-b border-border px-5 py-3 lg:flex-row lg:items-center">
            <div className="relative lg:w-96">
              <MagnifyingGlassIcon
                className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500"
                aria-hidden="true"
              />
              <Input
                type="search"
                aria-label={t('Search users')}
                placeholder={t('Search name, email, or ID')}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  if (page > 1) updateParams({});
                }}
                className="pl-10"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 lg:w-[28rem]">
              <Select
                aria-label={t('Unit')}
                value={unitId}
                onChange={(event) => updateParams({ unit: event.target.value })}
              >
                <option value="">{t('All units')}</option>
                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.is_active ? unit.name : `${unit.name} (${t('Archived')})`}
                  </option>
                ))}
              </Select>
              <Select
                aria-label={t('Shift')}
                value={shiftId}
                onChange={(event) => updateParams({ shift: event.target.value })}
              >
                <option value="">{t('All shifts')}</option>
                {shifts.map((shift) => (
                  <option key={shift.id} value={shift.id}>
                    {shift.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex min-h-10 flex-1 items-center justify-between gap-3">
              {hasFilters ? (
                <Button variant="ghost" onClick={clearFilters}>
                  {t('Clear filters')}
                </Button>
              ) : (
                <span />
              )}
              {result !== undefined && (
                <p className="text-sm tabular-nums text-gray-500" role="status">
                  {t(result.total === 1 ? '{{count}} user' : '{{count}} users', {
                    count: result.total,
                  })}
                </p>
              )}
            </div>
          </div>

          {activeQuery.isPending ? (
            <Loading className="py-16" text={t('Loading users...')} />
          ) : activeQuery.error !== null ? (
            <ErrorState
              message={t(activeQuery.error.message)}
              onRetry={() => void activeQuery.refetch()}
            />
          ) : result === undefined || result.total === 0 ? (
            renderEmpty()
          ) : (
            <div
              className={activeQuery.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}
              aria-busy={activeQuery.isPlaceholderData}
            >
              <UserTable
                users={result.items}
                currentUserId={currentUser?.id}
                canManageElevatedUsers={canManageElevatedUsers}
                onEdit={(user) => openDialog('form', user)}
                onAssign={(user) => openDialog('assign', user)}
                onEnrollFace={(user) => openDialog('enroll', user)}
                onDeactivate={(user) => openDialog('deactivate', user)}
              />
              <Pagination
                page={page}
                pages={result.pages}
                total={result.total}
                itemLabel={t('users')}
                onPageChange={(next) => {
                  updateParams({ page: next === 1 ? '' : String(next) });
                  window.scrollTo({ top: 0 });
                }}
              />
            </div>
          )}
        </Card>
      </div>

      <Modal
        isOpen={dialog === 'form'}
        onClose={closeDialog}
        title={
          selectedUser === null ? t('Add user') : t('Edit {{name}}', { name: selectedUser.name })
        }
        size="xl"
      >
        <UserForm
          user={selectedUser ?? undefined}
          canAssignElevatedRoles={canManageElevatedUsers}
          units={units}
          shifts={shifts}
          onSubmit={handleFormSubmit}
          onCancel={closeDialog}
          isLoading={saveMutation.isPending}
        />
      </Modal>

      <Modal
        isOpen={dialog === 'assign'}
        onClose={closeDialog}
        title={
          selectedUser?.is_active === false
            ? t('Activate {{name}}', { name: selectedUser.name })
            : t('Unit and shift for {{name}}', { name: selectedUser?.name })
        }
        description={
          selectedUser?.is_active === false
            ? t('They can check in again from today, in the unit and shift you choose.')
            : undefined
        }
        size="full"
      >
        {selectedUser !== null && (
          <UserAssignmentsPanel
            user={selectedUser}
            units={units}
            shifts={shifts}
            canBackdate={canManageElevatedUsers}
            onCancel={closeDialog}
            onSettled={() => void refreshUsers()}
            onSaved={(outcome) => {
              setDialog(null);
              setNotice(
                t(outcome === 'saved' ? 'Saved assignment for {{name}}' : 'Activated {{name}}', {
                  name: selectedUser.name,
                })
              );
            }}
          />
        )}
      </Modal>

      <Modal
        isOpen={dialog === 'deactivate'}
        onClose={closeDialog}
        title={t('Deactivate {{name}}?', { name: selectedUser?.name })}
        size="md"
      >
        {deactivateMutation.error !== null && (
          <Alert className="mb-4">{t(deactivateMutation.error.message)}</Alert>
        )}
        <p className="text-gray-600">
          {t('They can no longer check in or sign in, and their unit and shift assignments end. Attendance records are kept, and an administrator can activate them again.')}
        </p>
        <ModalFooter className="sm:mt-6">
          <Button
            type="button"
            variant="secondary"
            onClick={closeDialog}
            disabled={deactivateMutation.isPending}
          >
            {t('Cancel')}
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={() => selectedUser !== null && deactivateMutation.mutate(selectedUser)}
            isLoading={deactivateMutation.isPending}
            loadingText={t('Deactivating')}
          >
            {t('Deactivate')}
          </Button>
        </ModalFooter>
      </Modal>

      <EnrollmentModal
        isOpen={dialog === 'enroll'}
        onClose={closeDialog}
        user={selectedUser}
        onSuccess={() => void refreshUsers()}
        nextUser={nextToEnroll}
        onEnrollNext={setSelectedUser}
      />

      <UserImportModal
        isOpen={dialog === 'import'}
        onClose={closeDialog}
        onSuccess={() => void refreshUsers()}
      />
    </>
  );
}

export default UsersPage;

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MagnifyingGlassIcon, PlusIcon } from '@heroicons/react/24/outline';
import { DeviceTable } from '@/components/admin/DeviceTable';
import { copyText } from '@/components/system/copyText';
import { DeviceConfirmDialog } from '@/components/system/DeviceConfirmDialog';
import { DeviceCredentialDialog } from '@/components/system/DeviceCredentialDialog';
import { DeviceFormDialog } from '@/components/system/DeviceFormDialog';
import { compareByHealth, getDeviceHealth, needsAttention } from '@/components/system/deviceHealth';
import type { DeviceHealth } from '@/components/system/deviceHealth';
import { KioskSetupPanel } from '@/components/system/KioskSetup';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/ui/Loading';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState } from '@/components/ui/StateMessage';
import { queryKeys } from '@/lib/queryClient';
import { devicesApi } from '@/services/devices';
import type { Device, DeviceCredential, DeviceRegistration } from '@/types/device';
import { translate as t } from '@/i18n';
import { formatTime } from '@/utils/date';

const REFRESH_INTERVAL = 60_000;
const FETCH_SIZE = 100;
const PAGE_SIZE = 20;

type StatusFilter = 'all' | 'attention' | 'online' | 'deactivated';

const FILTERS: { value: StatusFilter; label: string; matches: (health: DeviceHealth) => boolean }[] = [
  { value: 'all', label: 'All', matches: () => true },
  { value: 'attention', label: 'Needs attention', matches: needsAttention },
  { value: 'online', label: 'Online', matches: (health) => health === 'online' },
  { value: 'deactivated', label: 'Deactivated', matches: (health) => health === 'deactivated' },
];

interface Notice {
  variant: 'success' | 'warning' | 'danger';
  key: string;
  options?: Parameters<typeof t>[1];
}

type OpenDialog =
  | { kind: 'form'; device: Device | null }
  | { kind: 'deactivate'; device: Device }
  | { kind: 'regenerate'; device: Device };

/** The API cannot sort or filter by last contact, so the whole fleet is loaded and judged here. */
async function listAllDevices(signal: AbortSignal): Promise<Device[]> {
  const first = await devicesApi.list({ page: 1, page_size: FETCH_SIZE }, signal);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.pages - 1) }, (_, index) =>
      devicesApi.list({ page: index + 2, page_size: FETCH_SIZE }, signal)
    )
  );
  return [first, ...rest].flatMap((page) => page.items);
}

export function DevicesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [credential, setCredential] = useState<DeviceCredential | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const devicesQuery = useQuery({
    queryKey: queryKeys.devices({ scope: 'all' }),
    queryFn: ({ signal }) => listAllDevices(signal),
    refetchInterval: REFRESH_INTERVAL,
  });
  const refreshDevices = () => queryClient.invalidateQueries({ queryKey: ['devices'] });

  const saveMutation = useMutation({
    mutationFn: async ({ device, data }: { device: Device | null; data: DeviceRegistration }) => {
      if (device === null) {
        return {
          created: await devicesApi.register({ ...data, location: data.location || undefined }),
        };
      }
      const { settings, ...details } = data;
      await devicesApi.update(device.id, details);
      if (settings !== undefined) {
        await devicesApi.updateSettings(device.id, settings);
      }
      return { created: null };
    },
    onSuccess: ({ created }, { data }) => {
      setDialog(null);
      if (created === null) {
        setNotice({ variant: 'success', key: 'Changes to {{name}} saved', options: { name: data.name } });
      } else {
        setCredential(created);
      }
    },
    onSettled: refreshDevices,
  });
  const toggleMutation = useMutation({
    mutationFn: (device: Device) =>
      device.is_active ? devicesApi.deactivate(device.id) : devicesApi.activate(device.id),
    onSuccess: (updated) => {
      setDialog(null);
      setNotice(
        updated.is_active
          ? {
              variant: 'success',
              key: '{{name}} activated. Sign in on the device again to connect it.',
              options: { name: updated.name },
            }
          : { variant: 'success', key: '{{name}} deactivated', options: { name: updated.name } }
      );
    },
    onError: (error, device) => {
      // Deactivating reports its error inside the confirmation dialog.
      if (!device.is_active) setNotice({ variant: 'danger', key: error.message });
    },
    onSettled: refreshDevices,
  });
  const regenerateMutation = useMutation({
    mutationFn: (device: Device) => devicesApi.regenerateSecret(device.id),
    onSuccess: (updated) => {
      setDialog(null);
      setCredential(updated);
    },
    onSettled: refreshDevices,
  });

  const openDialog = (next: OpenDialog) => {
    setNotice(null);
    saveMutation.reset();
    toggleMutation.reset();
    regenerateMutation.reset();
    setDialog(next);
  };

  const handleCopyId = async (device: Device) => {
    const copied = await copyText(device.id);
    setNotice(
      copied
        ? { variant: 'success', key: 'Device ID of {{name}} copied', options: { name: device.name } }
        : {
            variant: 'warning',
            key: 'The browser blocked copying. The device ID of {{name}} is {{id}}',
            options: { name: device.name, id: device.id },
          }
    );
  };

  const handleToggleStatus = (device: Device) => {
    if (device.is_active) {
      openDialog({ kind: 'deactivate', device });
    } else {
      setNotice(null);
      toggleMutation.mutate(device);
    }
  };

  // The fetch time, not the render time: a list that failed to refresh must not turn devices offline.
  const now = devicesQuery.dataUpdatedAt;
  const devices = devicesQuery.data ?? [];
  const searchText = search.trim().toLowerCase();
  const found = devices.filter((device) =>
    [device.name, device.location ?? '', device.id].some((value) =>
      value.toLowerCase().includes(searchText)
    )
  );
  const activeFilter = FILTERS.find((option) => option.value === filter) ?? FILTERS[0];
  const rows = found
    .filter((device) => activeFilter.matches(getDeviceHealth(device, now)))
    .sort((a, b) => compareByHealth(a, b, now));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);

  const addButton = (
    <Button
      leftIcon={<PlusIcon className="h-5 w-5" aria-hidden="true" />}
      onClick={() => openDialog({ kind: 'form', device: null })}
    >
      {t('Add device')}
    </Button>
  );

  return (
    <>
      <div className="space-y-5">
        <PageHeader
          title={t('Devices')}
          description={t('Kiosks and tablets where people check in and out')}
          actions={devicesQuery.data?.length === 0 ? undefined : addButton}
        />

        {notice !== null && (
          <Alert variant={notice.variant}>{t(notice.key, notice.options)}</Alert>
        )}
        {devicesQuery.error !== null && devicesQuery.data !== undefined && (
          <Alert variant="warning">
            {t('Status could not be refreshed. Showing the list from {{time}}.', {
              time: formatTime(new Date(now).toISOString()),
            })}
          </Alert>
        )}

        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <Card padding="none" className="overflow-hidden">
            {devicesQuery.isPending ? (
              <Loading className="py-24" text={t('Loading devices...')} />
            ) : devicesQuery.data === undefined ? (
              <ErrorState
                message={t(devicesQuery.error?.message ?? 'Devices are unavailable')}
                onRetry={() => void devicesQuery.refetch()}
              />
            ) : devices.length === 0 ? (
              <EmptyState
                className="py-20"
                title={t('No devices yet')}
                description={t(
                  'Add the first kiosk to get the device ID and secret it needs to sign in.'
                )}
                action={addButton}
              />
            ) : (
              <>
                <div className="flex flex-col gap-3 border-b border-border px-5 py-3 lg:flex-row lg:items-center lg:justify-between">
                  <div
                    role="group"
                    aria-label={t('Filter by status')}
                    className="-ml-2 flex flex-wrap gap-1"
                  >
                    {FILTERS.map((option) => {
                      const isSelected = option.value === filter;
                      const count = found.filter((device) =>
                        option.matches(getDeviceHealth(device, now))
                      ).length;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            setFilter(option.value);
                            setPage(1);
                          }}
                          className={`inline-flex min-h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors duration-150 pointer-coarse:min-h-11 ${
                            isSelected
                              ? 'bg-primary-50 text-primary-700'
                              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                          }`}
                        >
                          {t(option.label)}
                          <span className={`tabular-nums ${isSelected ? '' : 'text-gray-500'}`}>
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="relative w-full lg:max-w-xs">
                    <MagnifyingGlassIcon
                      className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500"
                      aria-hidden="true"
                    />
                    <Input
                      type="search"
                      aria-label={t('Search devices')}
                      placeholder={t('Name, location or ID')}
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        setPage(1);
                      }}
                      className="pl-10"
                    />
                  </div>
                </div>
                {rows.length === 0 ? (
                  <EmptyState
                    title={
                      searchText === '' && filter === 'attention'
                        ? t('No device needs attention')
                        : t('No devices match')
                    }
                    action={
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setSearch('');
                          setFilter('all');
                        }}
                      >
                        {t('Show all devices')}
                      </Button>
                    }
                  />
                ) : (
                  <DeviceTable
                    devices={rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)}
                    now={now}
                    onEdit={(device) => openDialog({ kind: 'form', device })}
                    onCopyId={(device) => void handleCopyId(device)}
                    onToggleStatus={handleToggleStatus}
                    onRegenerateSecret={(device) => openDialog({ kind: 'regenerate', device })}
                  />
                )}
                <Pagination
                  page={currentPage}
                  pages={pages}
                  total={rows.length}
                  itemLabel={t('devices')}
                  onPageChange={setPage}
                />
              </>
            )}
          </Card>
          <KioskSetupPanel />
        </div>
      </div>

      <DeviceFormDialog
        isOpen={dialog?.kind === 'form'}
        device={dialog?.kind === 'form' ? dialog.device : null}
        isSaving={saveMutation.isPending}
        error={saveMutation.error}
        onSubmit={(data) =>
          saveMutation.mutate({ device: dialog?.kind === 'form' ? dialog.device : null, data })
        }
        onClose={() => setDialog(null)}
      />

      <DeviceConfirmDialog
        isOpen={dialog?.kind === 'deactivate'}
        title={t('Deactivate {{name}}?', { name: dialog?.device?.name })}
        message={t(
          'It is signed out and cannot record attendance. Past records are kept, and you can activate it again at any time.'
        )}
        confirmText={t('Deactivate')}
        loadingText={t('Deactivating')}
        isLoading={toggleMutation.isPending}
        error={toggleMutation.error}
        onConfirm={() => {
          if (dialog?.kind === 'deactivate') toggleMutation.mutate(dialog.device);
        }}
        onClose={() => setDialog(null)}
      />

      <DeviceConfirmDialog
        isOpen={dialog?.kind === 'regenerate'}
        title={t('Regenerate the secret of {{name}}?', { name: dialog?.device?.name })}
        message={
          dialog?.device?.is_active === false
            ? t(
                'This also activates the device. The old secret stops working, and you get a new one to enter on the kiosk.'
              )
            : t(
                'The kiosk is signed out and the old secret stops working. It cannot record attendance until someone enters the new secret on it.'
              )
        }
        confirmText={t('Regenerate secret')}
        loadingText={t('Regenerating')}
        isLoading={regenerateMutation.isPending}
        error={regenerateMutation.error}
        onConfirm={() => {
          if (dialog?.kind === 'regenerate') regenerateMutation.mutate(dialog.device);
        }}
        onClose={() => setDialog(null)}
      />

      <DeviceCredentialDialog credential={credential} onClose={() => setCredential(null)} />
    </>
  );
}

export default DevicesPage;

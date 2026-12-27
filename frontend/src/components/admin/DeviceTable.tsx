import {
  ClipboardDocumentIcon,
  EllipsisVerticalIcon,
  KeyIcon,
  PencilIcon,
  PlayIcon,
  StopIcon,
} from '@heroicons/react/24/outline';
import type { ComponentType, SVGProps } from 'react';
import { getDeviceHealth } from '@/components/system/deviceHealth';
import type { DeviceHealth } from '@/components/system/deviceHealth';
import { StatusDot } from '@/components/system/StatusDot';
import type { StatusTone } from '@/components/system/StatusDot';
import { DisclosureMenu, disclosureMenuItemClass } from '@/components/ui/DisclosureMenu';
import { Table, TableBody, TableHead, Td, Th, Tr } from '@/components/ui/Table';
import type { Device, DeviceSettings } from '@/types/device';
import { formatRelative, formatShortDate, formatSmartDate } from '@/utils/date';
import { translate as t } from '@/i18n';

const DEVICE_TYPE_LABELS = {
  kiosk: 'Kiosk',
  tablet: 'Tablet',
  mobile: 'Mobile',
  web: 'Web',
} as const;

const HEALTH_LABELS: Record<DeviceHealth, { label: string; tone: StatusTone }> = {
  online: { label: 'Online', tone: 'success' },
  silent: { label: 'Not responding', tone: 'warning' },
  offline: { label: 'Offline', tone: 'danger' },
  never: { label: 'Never connected', tone: 'neutral' },
  deactivated: { label: 'Deactivated', tone: 'neutral' },
};

function AllowedActions({ settings }: { settings: DeviceSettings }) {
  if (settings.allow_check_in && settings.allow_check_out) return t('Check-in and check-out');
  if (settings.allow_check_in) return t('Check-in only');
  if (settings.allow_check_out) return t('Check-out only');
  return <span className="font-medium text-yellow-700">{t('Nothing allowed')}</span>;
}

interface DeviceTableProps {
  devices: Device[];
  /** When the list was fetched; status is judged against it. */
  now: number;
  onEdit: (device: Device) => void;
  onCopyId: (device: Device) => void;
  onToggleStatus: (device: Device) => void;
  onRegenerateSecret: (device: Device) => void;
}

export function DeviceTable({
  devices,
  now,
  onEdit,
  onCopyId,
  onToggleStatus,
  onRegenerateSecret,
}: DeviceTableProps) {
  return (
    <Table label={t('Devices table')}>
      <TableHead>
        <Th>{t('Device')}</Th>
        <Th>{t('Status')}</Th>
        <Th>{t('Last seen')}</Th>
        <Th>{t('Location')}</Th>
        <Th>{t('Type')}</Th>
        <Th>{t('Allowed actions')}</Th>
        {/* relative: keeps the hidden label inside the scroll region instead of widening the page */}
        <Th className="relative">
          <span className="sr-only">{t('Actions')}</span>
        </Th>
      </TableHead>
      <TableBody>
        {devices.map((device) => {
          const health = HEALTH_LABELS[getDeviceHealth(device, now)];
          const menuItems: {
            label: string;
            icon: ComponentType<SVGProps<SVGSVGElement>>;
            onSelect: (device: Device) => void;
          }[] = [
            { label: t('Edit'), icon: PencilIcon, onSelect: onEdit },
            { label: t('Copy device ID'), icon: ClipboardDocumentIcon, onSelect: onCopyId },
            { label: t('Regenerate secret'), icon: KeyIcon, onSelect: onRegenerateSecret },
            device.is_active
              ? { label: t('Deactivate'), icon: StopIcon, onSelect: onToggleStatus }
              : { label: t('Activate'), icon: PlayIcon, onSelect: onToggleStatus },
          ];

          return (
            <Tr key={device.id}>
              <Td className="min-w-44 font-medium text-gray-900">{device.name}</Td>
              <Td>
                <StatusDot tone={health.tone}>{t(health.label)}</StatusDot>
              </Td>
              <Td className="whitespace-nowrap">
                {device.last_seen_at === null ? (
                  <>
                    <p className="text-gray-900">{t('Never')}</p>
                    <p className="text-gray-500">
                      {t('Added {{date}}', { date: formatShortDate(device.created_at) })}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-gray-900">{formatRelative(device.last_seen_at)}</p>
                    <p className="text-gray-500">
                      <time dateTime={device.last_seen_at}>{formatSmartDate(device.last_seen_at)}</time>
                    </p>
                  </>
                )}
              </Td>
              <Td className="min-w-40">{device.location || '–'}</Td>
              <Td className="whitespace-nowrap">{t(DEVICE_TYPE_LABELS[device.device_type])}</Td>
              <Td className="whitespace-nowrap">
                <AllowedActions settings={device.settings} />
              </Td>
              <Td align="right" className="w-px py-1.5">
                <DisclosureMenu
                  label={t('Actions for {{name}}', { name: device.name })}
                  width={224}
                  triggerClassName="align-middle text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                  trigger={<EllipsisVerticalIcon className="mx-auto h-5 w-5" aria-hidden="true" />}
                >
                  {(close) =>
                    menuItems.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          close();
                          item.onSelect(device);
                        }}
                        className={disclosureMenuItemClass}
                      >
                        <item.icon className="mr-3 h-4 w-4 text-gray-500" aria-hidden="true" />
                        {item.label}
                      </button>
                    ))
                  }
                </DisclosureMenu>
              </Td>
            </Tr>
          );
        })}
      </TableBody>
    </Table>
  );
}

export default DeviceTable;

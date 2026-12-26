import { useState } from 'react';
import type { FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal, ModalFooter } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import type {
  CameraFacing,
  Device,
  DeviceMode,
  DeviceRegistration,
  DeviceSettings,
  DeviceType,
} from '@/types/device';
import { translate as t } from '@/i18n';

const DEFAULT_DEVICE_SETTINGS: DeviceSettings = {
  allow_check_in: true,
  allow_check_out: true,
  default_mode: 'check_in',
  camera_facing: 'user',
};

interface DeviceFormDialogProps {
  isOpen: boolean;
  /** The device being edited, or null to add one. */
  device: Device | null;
  isSaving: boolean;
  error: Error | null;
  onSubmit: (data: DeviceRegistration) => void;
  onClose: () => void;
}

export function DeviceFormDialog({ isOpen, device, onClose, ...form }: DeviceFormDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={device === null ? t('Add device') : t('Edit {{name}}', { name: device.name })}
      size="xl"
    >
      {/* Modal unmounts its children when closed, so every opening starts from fresh values. */}
      <DeviceForm device={device} onClose={onClose} {...form} />
    </Modal>
  );
}

function DeviceForm({
  device,
  isSaving,
  error,
  onSubmit,
  onClose,
}: Omit<DeviceFormDialogProps, 'isOpen'>) {
  const [name, setName] = useState(device?.name ?? '');
  const [location, setLocation] = useState(device?.location ?? '');
  const [deviceType, setDeviceType] = useState<DeviceType>(device?.device_type ?? 'kiosk');
  const [settings, setSettings] = useState<DeviceSettings>(device?.settings ?? DEFAULT_DEVICE_SETTINGS);
  const [nameError, setNameError] = useState(false);

  const isBlocked = !settings.allow_check_in && !settings.allow_check_out;

  const setActionEnabled = (action: 'allow_check_in' | 'allow_check_out', enabled: boolean) => {
    const next = { ...settings, [action]: enabled };
    // The API rejects a default mode that is switched off.
    if (next.allow_check_in !== next.allow_check_out) {
      next.default_mode = next.allow_check_in ? 'check_in' : 'check_out';
    }
    setSettings(next);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim() === '') {
      setNameError(true);
      return;
    }
    onSubmit({
      name: name.trim(),
      device_type: deviceType,
      location: location.trim(),
      settings,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
        {error !== null && <Alert className="sm:col-span-2">{t(error.message)}</Alert>}
        <Input
          label={t('Device name')}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setNameError(false);
          }}
          error={nameError ? t('Name is required') : undefined}
          placeholder={t('Main Entrance Kiosk')}
          maxLength={255}
          required
        />
        <Input
          label={t('Location')}
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          placeholder={t('Building A, Floor 1')}
          maxLength={255}
        />
        <Select
          label={t('Device type')}
          value={deviceType}
          onChange={(event) => setDeviceType(event.target.value as DeviceType)}
        >
          <option value="kiosk">{t('Kiosk')}</option>
          <option value="tablet">{t('Tablet')}</option>
          <option value="mobile">{t('Mobile')}</option>
          <option value="web">{t('Web')}</option>
        </Select>
        <Select
          label={t('Camera')}
          value={settings.camera_facing}
          onChange={(event) =>
            setSettings({ ...settings, camera_facing: event.target.value as CameraFacing })
          }
        >
          <option value="user">{t('Front camera')}</option>
          <option value="environment">{t('Rear camera')}</option>
        </Select>

        <fieldset>
          <legend className="text-sm font-medium text-gray-800">
            {t('What people can do here')}
          </legend>
          {(
            [
              ['allow_check_in', t('Check in')],
              ['allow_check_out', t('Check out')],
            ] as const
          ).map(([action, label]) => (
            <label
              key={action}
              className="flex min-h-10 cursor-pointer items-center gap-3 text-sm text-gray-800 pointer-coarse:min-h-11"
            >
              <input
                type="checkbox"
                checked={settings[action]}
                onChange={(event) => setActionEnabled(action, event.target.checked)}
                className="h-4 w-4 accent-primary-600"
              />
              {label}
            </label>
          ))}
        </fieldset>
        <Select
          label={t('Mode when the kiosk opens')}
          value={settings.default_mode}
          disabled={isBlocked}
          onChange={(event) =>
            setSettings({ ...settings, default_mode: event.target.value as DeviceMode })
          }
        >
          <option value="check_in" disabled={!settings.allow_check_in}>
            {t('Check in')}
          </option>
          <option value="check_out" disabled={!settings.allow_check_out}>
            {t('Check out')}
          </option>
        </Select>
        {isBlocked && (
          <Alert variant="warning" className="sm:col-span-2">
            {t('Nobody can check in or out on this kiosk until you allow at least one action.')}
          </Alert>
        )}
      </div>

      <ModalFooter>
        <Button type="button" variant="secondary" onClick={onClose} disabled={isSaving}>
          {t('Cancel')}
        </Button>
        <Button type="submit" isLoading={isSaving} loadingText={t('Saving')}>
          {device === null ? t('Add device') : t('Save changes')}
        </Button>
      </ModalFooter>
    </form>
  );
}

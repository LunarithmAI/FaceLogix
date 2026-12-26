import type { Device } from '@/types/device';

/** A kiosk sends a heartbeat every minute while its check-in page is open. */
const ONLINE_WITHIN_MS = 5 * 60_000;
const OFFLINE_AFTER_MS = 60 * 60_000;

export type DeviceHealth = 'offline' | 'silent' | 'never' | 'online' | 'deactivated';

/** Problems first, retired devices last. */
const HEALTH_ORDER: DeviceHealth[] = ['offline', 'silent', 'never', 'online', 'deactivated'];

export function getDeviceHealth(device: Device, now: number): DeviceHealth {
  if (!device.is_active) return 'deactivated';
  if (device.last_seen_at === null) return 'never';
  const silence = now - Date.parse(device.last_seen_at);
  if (silence < ONLINE_WITHIN_MS) return 'online';
  return silence < OFFLINE_AFTER_MS ? 'silent' : 'offline';
}

export function needsAttention(health: DeviceHealth): boolean {
  return health === 'offline' || health === 'silent' || health === 'never';
}

export function compareByHealth(a: Device, b: Device, now: number): number {
  return (
    HEALTH_ORDER.indexOf(getDeviceHealth(a, now)) - HEALTH_ORDER.indexOf(getDeviceHealth(b, now)) ||
    a.name.localeCompare(b.name)
  );
}

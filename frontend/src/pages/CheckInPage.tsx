import { useEffect, useRef, useState } from 'react';
import {
  ArrowPathIcon,
  ArrowRightEndOnRectangleIcon,
  ArrowRightStartOnRectangleIcon,
} from '@heroicons/react/24/outline';
import { StatusMessage, StatusPanel } from '@/components/attendance/StatusMessage';
import { CameraView } from '@/components/camera/CameraView';
import type { CameraViewHandle } from '@/components/camera/CameraView';
import { BrandMark } from '@/components/ui/BrandMark';
import { Clock } from '@/components/ui/Clock';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ConfirmModal } from '@/components/ui/Modal';
import { useCheckIn } from '@/hooks/useCheckIn';
import { devicesApi } from '@/services/devices';
import { useAuthStore } from '@/stores/authStore';
import type { CheckType } from '@/types/attendance';
import { translate as t } from '@/i18n';

const SUCCESS_DISPLAY_MS = 5_000;
const FAILURE_DISPLAY_MS = 9_000;

const actionIcons: Record<CheckType, typeof ArrowRightEndOnRectangleIcon> = {
  check_in: ArrowRightEndOnRectangleIcon,
  check_out: ArrowRightStartOnRectangleIcon,
};

interface KioskActionProps {
  type: CheckType;
  label: string;
  isPrimary: boolean;
  isPending: boolean;
  disabled: boolean;
  onPress: (type: CheckType) => void;
}

/** One tap takes the picture and records that action, so there is no mode to get wrong. */
function KioskAction({ type, label, isPrimary, isPending, disabled, onPress }: KioskActionProps) {
  const Icon = isPending ? ArrowPathIcon : actionIcons[type];
  return (
    <button
      type="button"
      onClick={() => onPress(type)}
      disabled={disabled}
      aria-busy={isPending}
      className={`flex min-w-0 flex-1 touch-manipulation select-none flex-col items-center justify-center gap-[1vh] rounded-2xl px-3 py-[3vh] text-2xl font-semibold leading-tight transition-colors duration-150 sm:text-4xl [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:gap-3 [@media(max-height:500px)]:text-xl ${
        isPrimary
          ? 'bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800'
          : 'bg-white text-gray-950 hover:bg-gray-100 active:bg-gray-200'
      } ${disabled && !isPending ? 'opacity-40' : ''}`}
    >
      <Icon
        className={`size-9 shrink-0 sm:size-14 [@media(max-height:500px)]:size-7 ${isPending ? 'animate-spin motion-reduce:animate-none' : ''}`}
        aria-hidden="true"
      />
      {isPending ? t('Checking') : label}
    </button>
  );
}

export function CheckInPage() {
  const session = useAuthStore((state) => state.session);
  const logout = useAuthStore((state) => state.logout);
  const device = session?.kind === 'device' ? session.device : null;
  const [settings, setSettings] = useState(device?.settings ?? null);
  const [pendingType, setPendingType] = useState<CheckType>('check_in');
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const cameraRef = useRef<CameraViewHandle>(null);
  const { checkIn, checkOut, isLoading, result, error, reset } = useCheckIn();
  const resetRef = useRef(reset);

  useEffect(() => {
    resetRef.current = reset;
  }, [reset]);

  useEffect(() => {
    const heartbeat = async () => {
      setSettings(await devicesApi.heartbeat());
    };
    void heartbeat().catch(() => undefined);
    const interval = window.setInterval(() => void heartbeat().catch(() => undefined), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  // Whatever happened to the last person must not greet the next one.
  useEffect(() => {
    if (result === null && error === null && captureError === null) return;
    const timer = window.setTimeout(
      () => {
        setCaptureError(null);
        resetRef.current();
      },
      result?.status === 'success' ? SUCCESS_DISPLAY_MS : FAILURE_DISPLAY_MS
    );
    return () => window.clearTimeout(timer);
  }, [result, error, captureError]);

  const handleAction = (type: CheckType) => {
    if (isLoading) return;
    reset();
    const imageData = cameraRef.current?.captureFrame() ?? null;
    if (imageData === null) {
      setCaptureError('The camera is not ready. Wait for the live preview, then try again.');
      return;
    }
    setCaptureError(null);
    setPendingType(type);
    const request = type === 'check_in' ? checkIn(imageData) : checkOut(imageData);
    void request.catch(() => undefined);
  };

  const actions: { type: CheckType; label: string }[] = [
    ...(settings?.allow_check_in === true
      ? [{ type: 'check_in' as const, label: t('Check in') }]
      : []),
    ...(settings?.allow_check_out === true
      ? [{ type: 'check_out' as const, label: t('Check out') }]
      : []),
  ];
  const problem = captureError ?? error?.message ?? null;
  const hasOutcome = result !== null || problem !== null;

  return (
    <main className="safe-top safe-bottom safe-left safe-right grid h-dvh grid-cols-1 grid-rows-[auto_auto_minmax(0,1fr)_auto] overflow-hidden bg-gray-950 text-white landscape:grid-cols-[minmax(0,1fr)_minmax(20rem,38%)] landscape:grid-rows-[auto_minmax(0,1fr)_auto]">
      <header className="flex items-center gap-3 px-4 py-3 sm:px-8 sm:py-5 landscape:col-start-2 landscape:row-start-1 [@media(max-height:500px)]:py-2">
        <BrandMark className="h-9 w-9 shrink-0" />
        <h1 className="min-w-0 flex-1 truncate text-lg font-medium">
          {device?.name ?? 'FaceLogix'}
        </h1>
        <LanguageSwitcher compact inverted />
        <button
          type="button"
          onClick={() => setIsSigningOut(true)}
          className="min-h-11 shrink-0 rounded-lg px-2 text-sm font-medium text-gray-300 hover:text-white"
        >
          {t('Sign out')}
        </button>
      </header>

      <section
        aria-label={t('Time and result')}
        className="@container min-h-[46vw] landscape:col-start-2 landscape:row-start-2 landscape:min-h-0 landscape:overflow-y-auto"
      >
        {result !== null ? (
          <StatusMessage result={result} className="h-full" />
        ) : problem !== null ? (
          <StatusPanel
            tone="danger"
            title={captureError !== null ? t('Camera not ready') : t('Attendance not recorded')}
            className="h-full"
          >
            <p className="text-[5.25cqi] leading-snug">{t(problem)}</p>
          </StatusPanel>
        ) : (
          <div className="flex h-full flex-col justify-center gap-[2cqi] px-4 sm:px-8">
            <Clock
              className="proportional-nums! text-[28cqi] font-semibold leading-none tracking-tighter landscape:text-[min(33cqi,30vh)]"
              dateClassName="text-[5.25cqi] text-gray-300"
            />
          </div>
        )}
      </section>

      <CameraView
        ref={cameraRef}
        showGuide={!hasOutcome}
        hint={isLoading ? t('Hold still') : undefined}
        className="rounded-none! landscape:col-start-1 landscape:row-span-3 landscape:row-start-1"
        initialFacing={settings?.camera_facing}
      />

      <div className="p-4 sm:p-8 landscape:col-start-2 landscape:row-start-3 [@media(max-height:500px)]:p-4">
        {actions.length === 0 ? (
          <div role="status" className="text-xl sm:text-3xl">
            <p className="font-semibold">{t('Attendance actions are disabled for this kiosk.')}</p>
            <p className="mt-2 text-gray-300">
              {t('Ask an administrator to turn on check-in or check-out for this device.')}
            </p>
          </div>
        ) : (
          <div className="flex gap-3 sm:gap-5">
            {actions.map(({ type, label }) => (
              <KioskAction
                key={type}
                type={type}
                label={label}
                isPrimary={actions.length === 1 || type === settings?.default_mode}
                isPending={isLoading && type === pendingType}
                disabled={isLoading}
                onPress={handleAction}
              />
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={isSigningOut}
        onClose={() => setIsSigningOut(false)}
        onConfirm={() => void logout()}
        title={t('Sign out this kiosk?')}
        message={t('Nobody can check in here until it is signed in again with its device ID and secret.')}
        confirmText={t('Sign out')}
      />
    </main>
  );
}

export default CheckInPage;

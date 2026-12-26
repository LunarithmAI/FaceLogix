import { useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { BrandMark } from '@/components/ui/BrandMark';
import { Button } from '@/components/ui/Button';
import { Clock } from '@/components/ui/Clock';
import { Input } from '@/components/ui/Input';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { useAuthStore } from '@/stores/authStore';
import { translate as t } from '@/i18n';

type LoginMode = 'user' | 'device';

const LOGIN_MODES: LoginMode[] = ['user', 'device'];
const DEVICE_ID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function LoginPage() {
  const navigate = useNavigate();
  const { loginUser, loginDevice, isLoading, error, clearError } = useAuthStore();
  const [mode, setMode] = useState<LoginMode>('user');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [deviceIdError, setDeviceIdError] = useState<string | undefined>(undefined);
  const [deviceSecret, setDeviceSecret] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const tabRefs = useRef<Partial<Record<LoginMode, HTMLButtonElement | null>>>({});

  const selectMode = (nextMode: LoginMode) => {
    setMode(nextMode);
    setShowSecret(false);
    setDeviceIdError(undefined);
    clearError();
  };

  const handleTabKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const nextMode = mode === 'user' ? 'device' : 'user';
    selectMode(nextMode);
    tabRefs.current[nextMode]?.focus();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    clearError();
    // The API rejects a malformed ID with a generic validation error, so catch it here.
    if (mode === 'device' && !DEVICE_ID_PATTERN.test(deviceId.trim())) {
      setDeviceIdError(t('This is not a complete device ID. Copy it from the device credentials.'));
      return;
    }
    try {
      if (mode === 'user') {
        await loginUser({ organization, email, password });
        void navigate('/admin', { replace: true });
      } else {
        await loginDevice({ device_id: deviceId.trim(), device_secret: deviceSecret.trim() });
        void navigate('/kiosk', { replace: true });
      }
    } catch {
      // The store exposes the normalized error in the form.
    }
  };

  const secretToggleLabel =
    mode === 'user'
      ? showSecret ? t('Hide password') : t('Show password')
      : showSecret ? t('Hide secret') : t('Show secret');

  return (
    <div className="flex min-h-dvh flex-col bg-surface lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(28rem,1fr)]">
      <div className="@container bg-gray-950 text-white">
        <div className="flex h-full flex-col justify-between gap-6 px-5 py-5 sm:px-10 sm:py-8 lg:p-14">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BrandMark className="h-9 w-9" />
              <p className="text-xl font-semibold">FaceLogix</p>
            </div>
            <LanguageSwitcher compact inverted />
          </div>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 lg:flex-col lg:gap-y-[1.5cqi]">
            <Clock
              className="proportional-nums! text-6xl font-medium leading-none tracking-tighter sm:text-8xl lg:text-[min(33cqi,50vh)]"
              dateClassName="text-base text-gray-300 sm:text-2xl lg:text-[3.6cqi]"
            />
          </div>
        </div>
      </div>

      <main className="flex flex-1 justify-center px-5 py-8 sm:px-10 sm:py-14 lg:items-center">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-semibold tracking-tight">{t('Sign in')}</h1>

          <div
            className="mt-6 grid grid-cols-2 border-b border-border"
            role="tablist"
            aria-label={t('Account type')}
          >
            {LOGIN_MODES.map((option) => {
              const isSelected = mode === option;
              return (
                <button
                  key={option}
                  ref={(element) => {
                    tabRefs.current[option] = element;
                  }}
                  type="button"
                  role="tab"
                  id={`login-tab-${option}`}
                  aria-selected={isSelected}
                  aria-controls="login-panel"
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => selectMode(option)}
                  onKeyDown={handleTabKeyDown}
                  className={`-mb-px min-h-12 border-b-2 px-3 text-base font-medium transition-colors ${
                    isSelected
                      ? 'border-primary-600 text-primary-700'
                      : 'border-transparent text-gray-600 hover:border-gray-300 hover:text-gray-900'
                  }`}
                >
                  {option === 'user' ? t('Staff') : t('Kiosk')}
                </button>
              );
            })}
          </div>

          <div
            id="login-panel"
            role="tabpanel"
            aria-labelledby={`login-tab-${mode}`}
            className="pt-6 lg:min-h-96"
          >
            {error && <Alert className="mb-5">{t(error)}</Alert>}

            <form
              key={mode}
              onSubmit={(event) => void handleSubmit(event)}
              className="space-y-5"
            >
              {mode === 'user' ? (
                <>
                  <Input
                    label={t('Organization')}
                    helperText={t('The short name your administrator gave you.')}
                    value={organization}
                    onChange={(event) => setOrganization(event.target.value)}
                    autoComplete="organization"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                  />
                  <Input
                    label={t('Email')}
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </>
              ) : (
                <>
                  <p className="text-sm text-gray-600">
                    {t('Use the device ID and secret shown when an administrator added this device.')}
                  </p>
                  <Input
                    label={t('Device ID')}
                    value={deviceId}
                    onChange={(event) => {
                      setDeviceId(event.target.value);
                      setDeviceIdError(undefined);
                    }}
                    error={deviceIdError}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                  />
                </>
              )}

              <div className="relative">
                <Input
                  label={mode === 'user' ? t('Password') : t('Device secret')}
                  type={showSecret ? 'text' : 'password'}
                  value={mode === 'user' ? password : deviceSecret}
                  onChange={(event) =>
                    mode === 'user'
                      ? setPassword(event.target.value)
                      : setDeviceSecret(event.target.value)
                  }
                  autoComplete={mode === 'user' ? 'current-password' : 'off'}
                  className="pr-12"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((visible) => !visible)}
                  className="absolute bottom-0 right-0 flex h-10 w-11 items-center justify-center rounded-lg text-gray-500 hover:text-gray-900 pointer-coarse:h-11"
                  aria-label={secretToggleLabel}
                >
                  {showSecret ? (
                    <EyeSlashIcon className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <EyeIcon className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                isLoading={isLoading}
                loadingText={t('Signing in')}
              >
                {mode === 'user' ? t('Sign in') : t('Open kiosk')}
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

export default LoginPage;

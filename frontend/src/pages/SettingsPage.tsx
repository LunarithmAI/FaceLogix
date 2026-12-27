import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircleIcon } from '@heroicons/react/24/outline';
import { SettingsSection } from '@/components/system/SettingsSection';
import { SystemStatusPanel } from '@/components/system/SystemStatusPanel';
import { ThresholdField } from '@/components/system/ThresholdField';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/ui/Loading';
import { PageHeader } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { ErrorState } from '@/components/ui/StateMessage';
import { useAuthStore } from '@/stores/authStore';
import { settingsApi } from '@/services/settings';
import type { OrgSettings } from '@/services/settings';
import { queryKeys } from '@/lib/queryClient';
import { ADMIN_ROLES } from '@/types/roles';
import { formatShortDate } from '@/utils/date';
import { translate as t } from '@/i18n';

const TIMEZONES = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Europe/Paris', label: 'Paris (CET)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Asia/Shanghai', label: 'Shanghai (CST)' },
  { value: 'Asia/Ho_Chi_Minh', label: 'Ho Chi Minh City (ICT)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEDT)' },
];

/** Ranges and defaults from OrgSettingsData in the backend. */
const LIVENESS = { min: 0.5, max: 0.99, defaultValue: 0.8 };
const FACE_MATCH = { min: 0.3, max: 0.95, defaultValue: 0.75 };

const SAVED_NOTE_MS = 5_000;

interface FormValues {
  name: string;
  timezone: string;
  settings: OrgSettings['settings'];
}

function toFormValues({ name, timezone, settings }: OrgSettings): FormValues {
  return {
    name,
    timezone,
    settings: {
      require_liveness: settings.require_liveness,
      liveness_threshold: settings.liveness_threshold,
      face_match_threshold: settings.face_match_threshold,
    },
  };
}

function isSame(a: FormValues, b: FormValues): boolean {
  return (
    a.name === b.name &&
    a.timezone === b.timezone &&
    a.settings.require_liveness === b.settings.require_liveness &&
    a.settings.liveness_threshold === b.settings.liveness_threshold &&
    a.settings.face_match_threshold === b.settings.face_match_threshold
  );
}

function clockIn(timezone: string): string | null {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    return null;
  }
}

export function SettingsPage() {
  const session = useAuthStore((state) => state.session);
  const isAdmin = session?.kind === 'user' && ADMIN_ROLES.includes(session.user.role);
  const orgQuery = useQuery({
    queryKey: queryKeys.settings,
    queryFn: ({ signal }) => settingsApi.getOrgSettings(signal),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('Settings')}
        description={t('Organization details, face recognition rules and system status')}
      />
      {!isAdmin && (
        <Alert variant="warning">
          {t('You have read-only access. Contact an administrator to make changes.')}
        </Alert>
      )}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_23rem]">
        {orgQuery.isPending ? (
          <Card>
            <Loading className="py-24" text={t('Loading settings...')} />
          </Card>
        ) : orgQuery.data === undefined ? (
          <Card>
            <ErrorState
              message={t(orgQuery.error?.message ?? 'Organization settings are unavailable')}
              onRetry={() => void orgQuery.refetch()}
            />
          </Card>
        ) : (
          <OrgSettingsForm org={orgQuery.data} isAdmin={isAdmin} />
        )}
        <SystemStatusPanel canTest={isAdmin} />
      </div>
    </div>
  );
}

function OrgSettingsForm({ org, isAdmin }: { org: OrgSettings; isAdmin: boolean }) {
  const queryClient = useQueryClient();
  // Only unsaved edits live here, so a background refetch never overwrites them.
  const [draft, setDraft] = useState<FormValues | null>(null);
  const [isSavedNoteVisible, setIsSavedNoteVisible] = useState(false);
  const saveMutation = useMutation({
    mutationFn: settingsApi.updateOrgSettings,
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.settings, updated);
      setDraft(null);
      setIsSavedNoteVisible(true);
    },
  });

  useEffect(() => {
    if (!isSavedNoteVisible) return;
    const timer = window.setTimeout(() => setIsSavedNoteVisible(false), SAVED_NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [isSavedNoteVisible]);

  const saved = toFormValues(org);
  const values = draft ?? saved;
  const { settings } = values;
  const isDirty = !isSame(values, saved);
  const isLocked = !isAdmin || saveMutation.isPending;
  const nameError = values.name.trim() === '' ? t('Name is required') : undefined;

  const change = (patch: Partial<FormValues>) => {
    setIsSavedNoteVisible(false);
    setDraft({ ...values, ...patch });
  };
  const changeSettings = (patch: Partial<FormValues['settings']>) =>
    change({ settings: { ...settings, ...patch } });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isAdmin && isDirty && nameError === undefined) {
      saveMutation.mutate({ ...values, name: values.name.trim() });
    }
  };

  const discard = () => {
    setDraft(null);
    saveMutation.reset();
  };

  const timezones = TIMEZONES.some((zone) => zone.value === org.timezone)
    ? TIMEZONES
    : [{ value: org.timezone, label: org.timezone }, ...TIMEZONES];
  const localTime = clockIn(values.timezone);

  return (
    <form onSubmit={handleSubmit} noValidate className="min-w-0 space-y-5">
      <Card padding="none" className="divide-y divide-border">
        <SettingsSection
          title={t('Organization')}
          description={t('The name people see, and the clock that attendance is measured against.')}
        >
          <div className="grid gap-x-12 gap-y-5 md:grid-cols-2 2xl:gap-x-16">
            <Input
              label={t('Organization name')}
              value={values.name}
              onChange={(event) => change({ name: event.target.value })}
              error={nameError}
              maxLength={255}
              disabled={isLocked}
            />
            <Select
              label={t('Timezone')}
              value={values.timezone}
              onChange={(event) => change({ timezone: event.target.value })}
              helperText={
                localTime === null
                  ? undefined
                  : t('It is now {{time}} there. Shift hours and attendance days follow this clock.', {
                      time: localTime,
                    })
              }
              disabled={isLocked}
            >
              {timezones.map((zone) => (
                <option key={zone.value} value={zone.value}>
                  {t(zone.label)}
                </option>
              ))}
            </Select>
            <dl className="contents text-sm">
              <div>
                <dt className="text-gray-500">{t('Organization sign-in name')}</dt>
                <dd className="mt-0.5 select-all font-medium text-gray-900">{org.slug}</dd>
              </div>
              <div>
                <dt className="text-gray-500">{t('Created')}</dt>
                <dd className="mt-0.5 font-medium text-gray-900">
                  {formatShortDate(org.created_at)}
                </dd>
              </div>
            </dl>
          </div>
        </SettingsSection>

        <SettingsSection
          title={t('Face verification')}
          description={t(
            'Applies to every check-in on a kiosk and to face enrollment, from the moment you save.'
          )}
        >
          <label className="flex cursor-pointer items-start gap-3 has-disabled:cursor-default">
            <input
              type="checkbox"
              checked={settings.require_liveness}
              onChange={(event) => changeSettings({ require_liveness: event.target.checked })}
              disabled={isLocked}
              className="mt-0.5 h-4 w-4 accent-primary-600"
            />
            <span>
              <span className="block text-sm font-medium text-gray-800">
                {t('Require a live person')}
              </span>
              <span className="mt-0.5 block text-sm text-gray-500">
                {t('Rejects photos and screens held up to the camera.')}
              </span>
            </span>
          </label>
          {!settings.require_liveness && (
            <Alert variant="warning" className="mt-4">
              {t('Without this check, anyone can check in for a colleague with a photo.')}
            </Alert>
          )}

          <div className="mt-6 grid gap-x-12 gap-y-8 border-t border-border pt-6 md:grid-cols-2 2xl:gap-x-16">
            <ThresholdField
              {...LIVENESS}
              label={t('Liveness threshold')}
              accessibleLabel={t('Liveness Threshold ({{percent}}%)', {
                percent: Math.round(settings.liveness_threshold * 100),
              })}
              description={
                settings.require_liveness
                  ? t('How sure the check must be that a real person is in front of the camera.')
                  : t('Not used while the live person check is off.')
              }
              lowerEffect={t('Fewer retries, easier to fool with a photo')}
              higherEffect={t('Harder to fool, more real people asked to retry')}
              value={settings.liveness_threshold}
              disabled={isLocked || !settings.require_liveness}
              onChange={(value) => changeSettings({ liveness_threshold: value })}
            />
            <ThresholdField
              {...FACE_MATCH}
              label={t('Face match threshold')}
              accessibleLabel={t('Face Match Threshold ({{percent}}%)', {
                percent: Math.round(settings.face_match_threshold * 100),
              })}
              description={t('How closely a face must resemble the enrolled photos to be recognized.')}
              lowerEffect={t('Recognizes more people, may pick the wrong one')}
              higherEffect={t('Fewer mix-ups, more people not recognized')}
              value={settings.face_match_threshold}
              disabled={isLocked}
              onChange={(value) => changeSettings({ face_match_threshold: value })}
            />
          </div>
        </SettingsSection>
      </Card>

      {isAdmin && (isDirty || isSavedNoteVisible) && (
        <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-xl border border-border bg-surface px-5 py-3 shadow-lg sm:flex-row sm:items-center sm:justify-between">
          {isDirty ? (
            <>
              <div className="min-w-0 text-sm">
                {saveMutation.error !== null ? (
                  <p role="alert" className="font-medium text-red-700">
                    {t(saveMutation.error.message)}
                  </p>
                ) : (
                  <p className="font-medium text-gray-900">{t('You have unsaved changes')}</p>
                )}
              </div>
              <div className="flex shrink-0 gap-3 max-sm:*:flex-1">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={discard}
                  disabled={saveMutation.isPending}
                >
                  {t('Discard')}
                </Button>
                <Button
                  type="submit"
                  isLoading={saveMutation.isPending}
                  loadingText={t('Saving')}
                  disabled={nameError !== undefined}
                >
                  {t('Save Changes')}
                </Button>
              </div>
            </>
          ) : (
            <p role="status" className="flex min-h-10 items-center gap-2 text-sm font-medium text-gray-900">
              <CheckCircleIcon className="h-5 w-5 text-green-700" aria-hidden="true" />
              {t('Settings saved successfully')}
            </p>
          )}
        </div>
      )}
    </form>
  );
}

export default SettingsPage;

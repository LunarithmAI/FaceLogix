import { useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRightStartOnRectangleIcon } from '@heroicons/react/24/outline';
import { addDays, startOfISOWeek } from 'date-fns';
import { Link, useLocation } from 'react-router';
import { OwnAttendance } from '@/components/records/OwnAttendance';
import { PasswordDialog } from '@/components/records/PasswordDialog';
import { Alert } from '@/components/ui/Alert';
import { Badge, RoleBadge } from '@/components/ui/Badge';
import { BrandMark } from '@/components/ui/BrandMark';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { Loading } from '@/components/ui/Loading';
import { PageHeader } from '@/components/ui/PageHeader';
import { ErrorState } from '@/components/ui/StateMessage';
import { authApi } from '@/services/auth';
import { useAuthStore } from '@/stores/authStore';
import type { UserProfile } from '@/types/auth';
import { OPERATOR_ROLES } from '@/types/roles';
import type { ShiftSummary } from '@/types/shift';
import { queryKeys } from '@/lib/queryClient';
import { formatApiDate, formatDate, formatShortDate } from '@/utils/date';
import { formatClock, formatShiftHours, shiftWindow } from '@/utils/timeTrack';
import { translate as t } from '@/i18n';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="px-5 py-4">
      <h2 className="text-sm text-gray-500">{title}</h2>
      <div className="mt-1">{children}</div>
    </section>
  );
}

function ShiftDetails({ shift }: { shift: ShiftSummary }) {
  const monday = startOfISOWeek(new Date());
  const hours = shiftWindow(shift);
  return (
    <>
      <p className="text-2xl font-semibold tracking-tight tabular-nums">
        {formatShiftHours(shift)}
      </p>
      <p className="mt-0.5 text-gray-600">{shift.name}</p>
      <ul className="mt-3 flex gap-1 text-sm" aria-label={t('Scheduled weekdays')}>
        {[0, 1, 2, 3, 4, 5, 6]
          .filter((weekday) => shift.scheduled_weekdays.includes(weekday))
          .map((weekday) => (
            <li
              key={weekday}
              className="rounded-md bg-gray-100 px-2 py-0.5 font-medium text-gray-700"
            >
              {formatDate(formatApiDate(addDays(monday, weekday)), 'EEEEEE')}
            </li>
          ))}
      </ul>
      <p className="mt-3 text-sm text-gray-600">
        {t('Late after {{late}}. Leaving before {{early}} counts as early.', {
          late: formatClock(hours.start + shift.late_grace_minutes),
          early: formatClock(hours.end - shift.early_departure_grace_minutes),
        })}
      </p>
    </>
  );
}

function ProfileDetails({ profile }: { profile: UserProfile }) {
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);

  return (
    <>
      <Card padding="none" className="divide-y divide-border">
        <Section title={t('Your shift')}>
          {profile.current_shift === null ? (
            <p className="font-medium">{t('Not assigned')}</p>
          ) : (
            <ShiftDetails shift={profile.current_shift} />
          )}
        </Section>
        <Section title={t('Unit')}>
          <p className="font-medium">{profile.current_unit?.name ?? t('Not assigned')}</p>
        </Section>
        {profile.managed_units.length > 0 && (
          <Section title={t('Managed units')}>
            <p className="font-medium">
              {profile.managed_units.map((unit) => unit.name).join(', ')}
            </p>
          </Section>
        )}
        <Section title={t('Face enrollment')}>
          {profile.enrolled_at === null ? (
            <>
              <Badge variant="warning" dot>
                {t('Not enrolled')}
              </Badge>
              <p className="mt-2 text-sm text-gray-600">
                {t('Kiosks cannot recognize you yet. Ask an administrator to enroll your face.')}
              </p>
            </>
          ) : (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Badge variant="success" dot>
                {t('Enrolled')}
              </Badge>
              <span className="text-sm text-gray-600">
                {t('since {{date}}', { date: formatShortDate(profile.enrolled_at) })}
              </span>
            </p>
          )}
        </Section>
        <Section title={t('Account')}>
          <p className="break-words font-medium">{profile.email ?? t('No email set')}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-600">
            <RoleBadge role={profile.role} />
            {!profile.is_active && <Badge>{t('Inactive')}</Badge>}
            {t('Created {{date}}', { date: formatShortDate(profile.created_at) })}
          </div>
          {passwordChanged && (
            <Alert variant="success" className="mt-4">
              {t('Password changed')}
            </Alert>
          )}
          <Button
            type="button"
            variant="secondary"
            className="mt-4 w-full"
            onClick={() => {
              setPasswordChanged(false);
              setIsChangingPassword(true);
            }}
          >
            {t('Change password')}
          </Button>
        </Section>
      </Card>
      <PasswordDialog
        isOpen={isChangingPassword}
        onClose={() => setIsChangingPassword(false)}
        onChanged={() => {
          setIsChangingPassword(false);
          setPasswordChanged(true);
        }}
      />
    </>
  );
}

/** Members have no admin shell, so their page brings its own bar. */
function MemberShell({ children }: { children: ReactNode }) {
  const role = useAuthStore((state) =>
    state.session?.kind === 'user' ? state.session.user.role : null
  );
  return (
    <div className="min-h-screen bg-surface-muted">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[96rem] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <span className="flex items-center gap-3 text-lg font-semibold tracking-tight">
            <BrandMark />
            FaceLogix
          </span>
          <div className="flex items-center gap-3">
            {role !== null && OPERATOR_ROLES.includes(role) && (
              <Link to="/admin" className="text-sm font-medium text-primary-700 hover:underline">
                {t('Dashboard')}
              </Link>
            )}
            <LanguageSwitcher compact />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[96rem] px-4 py-6 sm:px-6 lg:px-8 lg:pt-8">{children}</main>
    </div>
  );
}

function ProfileContent() {
  const logout = useAuthStore((state) => state.logout);
  const profileQuery = useQuery({
    queryKey: queryKeys.profile,
    queryFn: ({ signal }) => authApi.getCurrentUser(signal),
  });

  if (profileQuery.isPending) {
    return <Loading className="py-24" text={t('Loading profile...')} />;
  }
  if (profileQuery.error !== null) {
    return (
      <Card>
        <ErrorState
          message={t(profileQuery.error.message)}
          onRetry={() => void profileQuery.refetch()}
        />
      </Card>
    );
  }

  const profile = profileQuery.data;
  return (
    <div className="space-y-5">
      <PageHeader
        title={profile.name}
        description={t('Your attendance and account')}
        actions={
          <Button
            type="button"
            variant="secondary"
            onClick={() => void logout()}
            leftIcon={<ArrowRightStartOnRectangleIcon className="h-5 w-5" aria-hidden="true" />}
          >
            {t('Sign out')}
          </Button>
        }
      />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <OwnAttendance userId={profile.id} shift={profile.current_shift} />
        <ProfileDetails profile={profile} />
      </div>
    </div>
  );
}

export function ProfilePage() {
  const isInsideAdmin = useLocation().pathname.startsWith('/admin');
  return isInsideAdmin ? (
    <ProfileContent />
  ) : (
    <MemberShell>
      <ProfileContent />
    </MemberShell>
  );
}

export default ProfilePage;

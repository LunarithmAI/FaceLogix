import { useState } from 'react';
import type { FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Input } from '@/components/ui/Input';
import { ModalFooter } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { ApiClientError } from '@/services/apiError';
import type { User, CreateUserRequest, UpdateUserRequest } from '@/types/user';
import type { UserRole } from '@/types/roles';
import type { ShiftSummary } from '@/types/shift';
import type { UnitSummary } from '@/types/unit';
import { formatShiftHours } from '@/utils/timeTrack';
import { translate as t } from '@/i18n';

interface UserFormProps {
  user?: User;
  /** `managedUnitIds` is only passed when the person is a manager and their units changed. */
  onSubmit: (
    data: CreateUserRequest | UpdateUserRequest,
    managedUnitIds?: string[]
  ) => Promise<void>;
  onCancel: () => void;
  canAssignElevatedRoles: boolean;
  units?: UnitSummary[];
  shifts?: ShiftSummary[];
  isLoading?: boolean;
}

/** PATCH ignores missing fields, so clearing one needs an explicit null. */
type ProfileChanges = Omit<UpdateUserRequest, 'email' | 'external_id'> & {
  email?: string | null;
  external_id?: string | null;
};

const conflictFields: Record<string, 'email' | 'external_id'> = {
  'Email already exists': 'email',
  'External ID already exists': 'external_id',
};

/** The server is stricter about addresses than the browser and only says which field failed. */
function isEmailRejection(error: Error): boolean {
  return (
    error instanceof ApiClientError &&
    error.status === 422 &&
    Array.isArray(error.details) &&
    error.details.some((issue: { loc?: unknown }) => {
      return Array.isArray(issue.loc) && issue.loc.includes('email');
    })
  );
}

export function UserForm({
  user,
  onSubmit,
  onCancel,
  canAssignElevatedRoles,
  units = [],
  shifts = [],
  isLoading = false,
}: UserFormProps) {
  const [formData, setFormData] = useState({
    email: user?.email ?? '',
    name: user?.name ?? '',
    password: '',
    role: user?.role ?? ('member' as UserRole),
    external_id: user?.external_id ?? '',
    unit_id: '',
    shift_id: '',
  });
  const [managedUnitIds, setManagedUnitIds] = useState(
    user?.managed_units.map((unit) => unit.id) ?? []
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (changes: Partial<typeof formData>) =>
    setFormData((current) => ({ ...current, ...changes }));

  const activeUnits = units.filter((unit) => unit.is_active);
  const activeShifts = shifts.filter((shift) => shift.is_active);
  const unitRequired = user === undefined && !canAssignElevatedRoles && units.length > 0;
  const showManagedUnits = canAssignElevatedRoles && formData.role === 'manager';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const name = formData.name.trim();
    const email = formData.email.trim();
    const externalId = formData.external_id.trim();

    const nextErrors: Record<string, string> = {};
    if (name === '') nextErrors.name = 'Name is required';
    if (user === undefined && formData.password !== '' && formData.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters';
    }
    if (unitRequired && formData.unit_id === '') {
      nextErrors.unit_id = 'Choose one of the units you manage';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const savedUnitIds = user?.role === 'manager' ? user.managed_units.map((unit) => unit.id) : [];
    const managedUnitsChanged =
      savedUnitIds.length !== managedUnitIds.length ||
      savedUnitIds.some((id) => !managedUnitIds.includes(id));
    const scope = showManagedUnits && managedUnitsChanged ? managedUnitIds : undefined;

    try {
      if (user !== undefined) {
        const changes: ProfileChanges = {};
        if (email !== (user.email ?? '')) changes.email = email || null;
        if (name !== user.name) changes.name = name;
        if (formData.role !== user.role) changes.role = formData.role;
        if (externalId !== (user.external_id ?? '')) changes.external_id = externalId || null;
        await onSubmit(changes as UpdateUserRequest, scope);
      } else {
        await onSubmit(
          {
            name,
            email: email || undefined,
            password: formData.password || undefined,
            role: formData.role,
            external_id: externalId || undefined,
            unit_id: formData.unit_id || undefined,
            shift_id: formData.shift_id || undefined,
          },
          scope
        );
      }
    } catch (error) {
      if (!(error instanceof Error)) {
        return;
      }
      setErrors(
        isEmailRejection(error)
          ? { email: 'Please enter a valid email address' }
          : { [conflictFields[error.message] ?? 'submit']: error.message }
      );
    }
  };

  const errorFor = (field: string) =>
    errors[field] === undefined ? undefined : t(errors[field]);

  return (
    <form onSubmit={(event) => void handleSubmit(event)}>
      {errors.submit !== undefined && <Alert className="mb-5">{t(errors.submit)}</Alert>}

      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
        <Input
          label={t('Name')}
          value={formData.name}
          onChange={(event) => set({ name: event.target.value })}
          error={errorFor('name')}
          autoComplete="off"
          maxLength={255}
          required
        />
        <Input
          label={t('External ID')}
          value={formData.external_id}
          onChange={(event) => set({ external_id: event.target.value })}
          error={errorFor('external_id')}
          helperText={t('Optional. Matches this person to rows in an import file.')}
          autoComplete="off"
          maxLength={255}
        />
        {user === undefined && (
          <>
            <Select
              id="user-unit"
              label={t('Unit')}
              value={formData.unit_id}
              onChange={(event) => set({ unit_id: event.target.value })}
              error={errorFor('unit_id')}
            >
              <option value="">{t(unitRequired ? 'Select unit' : 'Not assigned')}</option>
              {activeUnits.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.name}
                </option>
              ))}
            </Select>
            <Select
              id="user-shift"
              label={t('Shift')}
              value={formData.shift_id}
              onChange={(event) => set({ shift_id: event.target.value })}
            >
              <option value="">{t('Not assigned')}</option>
              {activeShifts.map((shift) => (
                <option key={shift.id} value={shift.id}>
                  {`${shift.name}, ${formatShiftHours(shift)}`}
                </option>
              ))}
            </Select>
          </>
        )}
      </div>

      <fieldset className="mt-6 border-t border-border pt-5">
        <legend className="sr-only">{t('FaceLogix account')}</legend>
        <p className="font-semibold text-gray-900" aria-hidden="true">
          {t('FaceLogix account')}
        </p>
        <p className="mt-1 text-sm text-gray-500">
          {user === undefined
            ? t('Email and password are only for signing in. People can check in by face without them.')
            : t('The email is only for signing in. People can check in by face without one.')}
        </p>
        <div className="mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Input
            label={t('Email')}
            type="email"
            value={formData.email}
            onChange={(event) => set({ email: event.target.value })}
            error={errorFor('email')}
            autoComplete="off"
          />
          {user === undefined && (
            <Input
              label={t('Password')}
              type="password"
              value={formData.password}
              onChange={(event) => set({ password: event.target.value })}
              error={errorFor('password')}
              helperText={t('At least 8 characters')}
              autoComplete="new-password"
            />
          )}
          <Select
            id="user-role"
            label={t('Role')}
            value={formData.role}
            onChange={(event) => set({ role: event.target.value as UserRole })}
          >
            <option value="member">{t('Member')}</option>
            {canAssignElevatedRoles && <option value="manager">{t('Manager')}</option>}
            {canAssignElevatedRoles && <option value="admin">{t('Admin')}</option>}
            {canAssignElevatedRoles && <option value="super_admin">{t('Super Admin')}</option>}
          </Select>
        </div>
      </fieldset>

      {showManagedUnits && (
        <fieldset className="mt-6 border-t border-border pt-5">
          <legend className="sr-only">{t('Managed units')}</legend>
          <p className="font-semibold text-gray-900" aria-hidden="true">
            {t('Managed units')}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            {t('A manager only sees people and attendance in the units ticked here.')}
          </p>
          <div className="mt-2 grid sm:grid-cols-2 sm:gap-x-5">
            {units
              .filter((unit) => unit.is_active || managedUnitIds.includes(unit.id))
              .map((unit) => (
                <label
                  key={unit.id}
                  className="flex min-h-10 cursor-pointer items-center gap-3 text-sm text-gray-800 pointer-coarse:min-h-11"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-primary-600"
                    checked={managedUnitIds.includes(unit.id)}
                    onChange={(event) =>
                      setManagedUnitIds((current) =>
                        event.target.checked
                          ? [...current, unit.id]
                          : current.filter((id) => id !== unit.id)
                      )
                    }
                  />
                  {unit.name}
                  {!unit.is_active && <span className="text-gray-500">{t('Archived')}</span>}
                </label>
              ))}
          </div>
        </fieldset>
      )}

      <ModalFooter className="sm:mt-6">
        <Button type="button" variant="secondary" onClick={onCancel}>
          {t('Cancel')}
        </Button>
        <Button type="submit" isLoading={isLoading} loadingText={t('Saving')}>
          {user === undefined ? t('Add user') : t('Save details')}
        </Button>
      </ModalFooter>
    </form>
  );
}

export default UserForm;

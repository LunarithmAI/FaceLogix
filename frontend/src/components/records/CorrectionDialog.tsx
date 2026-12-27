import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal, ModalFooter } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { reportsApi } from '@/services/reports';
import { usersApi } from '@/services/users';
import type { AttendanceCorrectionRequest, CheckType } from '@/types/attendance';
import type { User } from '@/types/user';
import { queryClient } from '@/lib/queryClient';
import { formatDateTime } from '@/utils/date';
import { translate as t } from '@/i18n';

export interface CorrectableEvent {
  id: string;
  user_id: string;
  user_name: string;
  check_type: CheckType;
  timestamp: string;
  status: string;
}

type CorrectedStatus = NonNullable<AttendanceCorrectionRequest['status']>;
const correctedStatuses: CorrectedStatus[] = ['on_time', 'late', 'early_departure', 'unscheduled'];

async function loadActiveUsers(signal: AbortSignal): Promise<User[]> {
  const users: User[] = [];
  let page = 1;
  let pages = 1;
  do {
    const response = await usersApi.list({ page, page_size: 100, is_active: true }, signal);
    users.push(...response.items);
    pages = response.pages;
    page += 1;
  } while (page <= pages);
  return users;
}

function CorrectionForm({ event, onClose }: { event: CorrectableEvent; onClose: () => void }) {
  const [userId, setUserId] = useState(event.user_id);
  const [eventTime, setEventTime] = useState(() =>
    format(parseISO(event.timestamp), "yyyy-MM-dd'T'HH:mm")
  );
  const [type, setType] = useState<CheckType>(event.check_type);
  const [status, setStatus] = useState<CorrectedStatus | ''>(
    correctedStatuses.find((value) => value === event.status) ?? ''
  );
  const [reason, setReason] = useState('');
  const usersQuery = useQuery({
    queryKey: ['users', 'attendance-correction'],
    queryFn: ({ signal }) => loadActiveUsers(signal),
  });
  const users = usersQuery.data ?? [];
  const correctionMutation = useMutation({
    mutationFn: () =>
      reportsApi.correctAttendance(event.id, {
        user_id: userId || undefined,
        event_time: new Date(eventTime).toISOString(),
        type,
        status: status || undefined,
        reason: reason.trim(),
      }),
    onSuccess: async () => {
      onClose();
      await Promise.all(
        ['attendance', 'dashboard', 'reports'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] })
        )
      );
    },
  });

  return (
    <form
      className="space-y-4"
      onSubmit={(submitEvent) => {
        submitEvent.preventDefault();
        correctionMutation.mutate();
      }}
    >
      {correctionMutation.error !== null && <Alert>{t(correctionMutation.error.message)}</Alert>}
      <Select
        label={t('User')}
        value={userId}
        onChange={(change) => setUserId(change.target.value)}
        helperText={usersQuery.isPending ? t('Loading users...') : undefined}
        error={usersQuery.error === null ? undefined : t(usersQuery.error.message)}
        required
      >
        <option value="">{t('Select user')}</option>
        {event.user_id !== '' && !users.some((user) => user.id === event.user_id) && (
          <option value={event.user_id}>{event.user_name}</option>
        )}
        {users.map((user) => (
          <option key={user.id} value={user.id}>
            {user.name}
          </option>
        ))}
      </Select>
      <Input
        label={t('Event time')}
        type="datetime-local"
        value={eventTime}
        onChange={(change) => setEventTime(change.target.value)}
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label={t('Type')}
          value={type}
          onChange={(change) => setType(change.target.value as CheckType)}
        >
          <option value="check_in">{t('Check In')}</option>
          <option value="check_out">{t('Check Out')}</option>
        </Select>
        <Select
          label={t('Status')}
          value={status}
          onChange={(change) => setStatus(change.target.value as CorrectedStatus | '')}
          helperText={status === '' ? t('Worked out from the shift hours') : undefined}
        >
          <option value="">{t('Recalculate')}</option>
          {correctedStatuses.map((value) => (
            <option key={value} value={value}>
              {t(value)}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <label
          htmlFor="correction-reason"
          className="mb-1.5 block text-sm font-medium text-gray-800"
        >
          {t('Reason')}
        </label>
        <textarea
          id="correction-reason"
          value={reason}
          onChange={(change) => setReason(change.target.value)}
          minLength={3}
          required
          aria-describedby="correction-reason-help"
          className="block min-h-24 w-full rounded-lg border border-gray-300 bg-surface px-3 py-2 text-base hover:border-gray-400 focus-visible:outline-offset-0 sm:text-sm"
        />
        <p id="correction-reason-help" className="mt-1.5 text-sm text-gray-500">
          {t('Saved with the corrected record.')}
        </p>
      </div>
      <ModalFooter>
        <Button type="button" variant="secondary" onClick={onClose}>
          {t('Cancel')}
        </Button>
        <Button type="submit" isLoading={correctionMutation.isPending}>
          {t('Save correction')}
        </Button>
      </ModalFooter>
    </form>
  );
}

interface CorrectionDialogProps {
  event: CorrectableEvent | null;
  onClose: () => void;
}

export function CorrectionDialog({ event, onClose }: CorrectionDialogProps) {
  return (
    <Modal
      isOpen={event !== null}
      onClose={onClose}
      title={t('Correct attendance')}
      description={
        event === null
          ? undefined
          : `${event.user_name}, ${
              event.check_type === 'check_in' ? t('Check In') : t('Check Out')
            }, ${formatDateTime(event.timestamp)}`
      }
      size="lg"
    >
      {event !== null && <CorrectionForm key={event.id} event={event} onClose={onClose} />}
    </Modal>
  );
}

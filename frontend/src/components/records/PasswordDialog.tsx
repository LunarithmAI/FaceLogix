import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal, ModalFooter } from '@/components/ui/Modal';
import { authApi } from '@/services/auth';
import { translate as t } from '@/i18n';

interface PasswordDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onChanged: () => void;
}

function PasswordForm({ onClose, onChanged }: Omit<PasswordDialogProps, 'isOpen'>) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldError, setFieldError] = useState<{ field: 'new' | 'confirm'; message: string }>();
  const passwordMutation = useMutation({
    mutationFn: () => authApi.changePassword(currentPassword, newPassword),
    onSuccess: onChanged,
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (newPassword.length < 8) {
      setFieldError({ field: 'new', message: 'New password must be at least 8 characters' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFieldError({ field: 'confirm', message: 'Passwords do not match' });
      return;
    }
    setFieldError(undefined);
    passwordMutation.mutate();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {passwordMutation.error !== null && <Alert>{t(passwordMutation.error.message)}</Alert>}
      <Input
        label={t('Current Password')}
        type="password"
        autoComplete="current-password"
        value={currentPassword}
        onChange={(event) => setCurrentPassword(event.target.value)}
        required
      />
      <Input
        label={t('New Password')}
        type="password"
        autoComplete="new-password"
        value={newPassword}
        onChange={(event) => setNewPassword(event.target.value)}
        required
        helperText={t('Must be at least 8 characters')}
        error={fieldError?.field === 'new' ? t(fieldError.message) : undefined}
      />
      <Input
        label={t('Confirm New Password')}
        type="password"
        autoComplete="new-password"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        required
        error={fieldError?.field === 'confirm' ? t(fieldError.message) : undefined}
      />
      <ModalFooter>
        <Button type="button" variant="secondary" onClick={onClose}>
          {t('Cancel')}
        </Button>
        <Button type="submit" isLoading={passwordMutation.isPending}>
          {t('Change password')}
        </Button>
      </ModalFooter>
    </form>
  );
}

export function PasswordDialog({ isOpen, onClose, onChanged }: PasswordDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('Change password')}>
      {isOpen && <PasswordForm onClose={onClose} onChanged={onChanged} />}
    </Modal>
  );
}

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Modal, ModalFooter } from '@/components/ui/Modal';
import { translate as t } from '@/i18n';

interface DeviceConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText: string;
  loadingText: string;
  isLoading: boolean;
  error: Error | null;
  onConfirm: () => void;
  onClose: () => void;
}

/** Confirmation that keeps a failed request visible in the dialog instead of behind it. */
export function DeviceConfirmDialog({
  isOpen,
  title,
  message,
  confirmText,
  loadingText,
  isLoading,
  error,
  onConfirm,
  onClose,
}: DeviceConfirmDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <p className="text-sm text-gray-600">{message}</p>
      {error !== null && <Alert className="mt-4">{t(error.message)}</Alert>}
      <ModalFooter>
        <Button type="button" variant="secondary" onClick={onClose} disabled={isLoading}>
          {t('Cancel')}
        </Button>
        <Button
          type="button"
          variant="danger"
          onClick={onConfirm}
          isLoading={isLoading}
          loadingText={loadingText}
        >
          {confirmText}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

import { useRef, useState } from 'react';
import { CheckIcon, ClipboardDocumentIcon } from '@heroicons/react/24/outline';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Modal, ModalFooter } from '@/components/ui/Modal';
import { copyText } from '@/components/system/copyText';
import { KioskSignInSteps } from '@/components/system/KioskSetup';
import type { DeviceCredential } from '@/types/device';
import { translate as t } from '@/i18n';

interface DeviceCredentialDialogProps {
  credential: DeviceCredential | null;
  onClose: () => void;
}

type CopyTarget = 'id' | 'secret' | 'both';

export function DeviceCredentialDialog({ credential, onClose }: DeviceCredentialDialogProps) {
  const [closeBlocked, setCloseBlocked] = useState(false);

  const handleClose = () => {
    setCloseBlocked(false);
    onClose();
  };

  // The secret cannot be fetched again, so Escape or a stray click must not lose it.
  return (
    <Modal
      isOpen={credential !== null}
      onClose={() => setCloseBlocked(true)}
      title={t('Credentials for {{name}}', { name: credential?.name })}
      size="xl"
      showCloseButton={false}
    >
      {credential !== null && (
        <CredentialBody credential={credential} closeBlocked={closeBlocked} onClose={handleClose} />
      )}
    </Modal>
  );
}

interface CredentialBodyProps {
  credential: DeviceCredential;
  closeBlocked: boolean;
  onClose: () => void;
}

function CredentialBody({ credential, closeBlocked, onClose }: CredentialBodyProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<CopyTarget | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);

  const copy = async (target: CopyTarget) => {
    const text = {
      id: credential.id,
      secret: credential.device_secret,
      both: `${t('Device ID')}: ${credential.id}\n${t('Device secret')}: ${credential.device_secret}`,
    }[target];
    const succeeded = await copyText(text, containerRef.current ?? undefined);
    setCopied(succeeded ? target : null);
    setCopyFailed(!succeeded);
  };

  const fields = [
    { target: 'id' as const, label: t('Device ID'), value: credential.id, copyLabel: t('Copy device ID') },
    {
      target: 'secret' as const,
      label: t('Device secret'),
      value: credential.device_secret,
      copyLabel: t('Copy device secret'),
    },
  ];

  return (
    <div ref={containerRef}>
      <Alert variant="warning">
        <p className="font-semibold">{t('This secret is shown only once')}</p>
        <p className="mt-0.5 text-pretty">
          {t('Copy it before you close this dialog. If it is lost, you have to regenerate it.')}
        </p>
      </Alert>

      <dl className="mt-4 divide-y divide-border rounded-lg border border-border">
        {fields.map((field) => (
          <div key={field.target} className="flex items-center gap-3 py-3 pl-4 pr-3">
            <div className="min-w-0 flex-1">
              <dt className="text-sm text-gray-500">{field.label}</dt>
              <dd className="mt-0.5 select-all break-all font-mono text-sm text-gray-900">
                {field.value}
              </dd>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="shrink-0"
              aria-label={field.copyLabel}
              leftIcon={
                copied === field.target ? (
                  <CheckIcon className="h-4 w-4 text-green-700" aria-hidden="true" />
                ) : (
                  <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />
                )
              }
              onClick={() => void copy(field.target)}
            >
              {copied === field.target ? t('Copied') : t('Copy')}
            </Button>
          </div>
        ))}
      </dl>
      <p className="sr-only" role="status">
        {copied !== null ? t('Copied') : ''}
      </p>
      {copyFailed && (
        <Alert className="mt-3">
          {t('The browser blocked copying. Select the text and copy it yourself.')}
        </Alert>
      )}

      <h3 className="mb-3 mt-5 font-semibold">{t('Sign in on the kiosk')}</h3>
      <KioskSignInSteps />

      {closeBlocked && (
        <Alert variant="warning" className="mt-5">
          {t('Save the secret first, then select "{{button}}" to close.', {
            button: t('I have saved it'),
          })}
        </Alert>
      )}
      <ModalFooter>
        <Button type="button" variant="secondary" onClick={() => void copy('both')}>
          {copied === 'both' ? t('Both copied') : t('Copy both')}
        </Button>
        <Button type="button" onClick={onClose}>
          {t('I have saved it')}
        </Button>
      </ModalFooter>
    </div>
  );
}

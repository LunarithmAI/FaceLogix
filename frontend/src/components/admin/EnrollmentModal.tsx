import { useRef, useState } from 'react';
import { CameraIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { CameraView } from '@/components/camera/CameraView';
import type { CameraViewHandle } from '@/components/camera/CameraView';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Modal, ModalFooter } from '@/components/ui/Modal';
import { usersApi } from '@/services/users';
import type { User } from '@/types/user';
import { formatShortDate } from '@/utils/date';
import { translate as t } from '@/i18n';

interface EnrollmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onSuccess?: () => void;
  /** The next person still waiting, so a queue can be worked through without reopening. */
  nextUser?: User | null;
  onEnrollNext?: (user: User) => void;
}

const MIN_CAPTURES = 3;
const MAX_CAPTURES = 5;

interface Capture {
  id: number;
  src: string;
}

type EnrollmentSessionProps = Omit<EnrollmentModalProps, 'isOpen' | 'user'> & { user: User };

/** Mounted per person, so photos and results can never carry over to somebody else. */
function EnrollmentSession({
  user,
  onClose,
  onSuccess,
  nextUser,
  onEnrollNext,
}: EnrollmentSessionProps) {
  const [captures, setCaptures] = useState<Capture[]>([]);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const cameraRef = useRef<CameraViewHandle>(null);
  const nextCaptureId = useRef(0);
  const isFull = captures.length >= MAX_CAPTURES;
  const isReady = captures.length >= MIN_CAPTURES;

  const handleCapture = () => {
    const src = cameraRef.current?.captureFrame() ?? null;
    if (src === null) {
      setError('The camera is not ready. Wait for the live preview, then try again.');
      return;
    }
    nextCaptureId.current += 1;
    const capture = { id: nextCaptureId.current, src };
    setError(null);
    setCaptures((current) => [...current, capture].slice(0, MAX_CAPTURES));
  };

  const handleEnroll = async () => {
    if (!isReady) {
      return;
    }
    setIsEnrolling(true);
    setError(null);
    try {
      await usersApi.enrollFace({
        user_id: user.id,
        images: captures.map((capture) => capture.src),
      });
      setSuccess(true);
      onSuccess?.();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Face enrollment failed.');
    } finally {
      setIsEnrolling(false);
    }
  };

  if (success) {
    return (
      <>
        <div className="py-10 text-center" role="status" aria-live="polite">
          <p className="text-lg font-semibold text-gray-900">
            {t('{{name}} can now check in by face', { name: user.name })}
          </p>
          <p className="mt-1 text-gray-500">
            {t('{{count}} photos were enrolled.', { count: captures.length })}
          </p>
        </div>
        <ModalFooter>
          <Button type="button" variant={nextUser ? 'secondary' : 'primary'} onClick={onClose}>
            {t('Close')}
          </Button>
          {nextUser && (
            <Button type="button" onClick={() => onEnrollNext?.(nextUser)}>
              {t('Enroll {{name}} next', { name: nextUser.name })}
            </Button>
          )}
        </ModalFooter>
      </>
    );
  }

  return (
    <>
      {error !== null && <Alert className="mb-4">{t(error)}</Alert>}
      <div className="grid gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <CameraView ref={cameraRef} showGuide className="aspect-[4/3] w-full" />
          <Button
            type="button"
            size="lg"
            variant={isReady ? 'secondary' : 'primary'}
            onClick={handleCapture}
            disabled={isFull || isEnrolling}
            leftIcon={<CameraIcon className="h-5 w-5" aria-hidden="true" />}
            className="mt-3 w-full"
          >
            {t('Take photo')}
          </Button>
        </div>
        <div>
          <h3 className="font-semibold text-gray-900" aria-live="polite">
            {t('{{count}} of {{max}} photos taken', { count: captures.length, max: MAX_CAPTURES })}
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {isFull
              ? t('Remove a photo to take another.')
              : isReady
                ? t('Enough to enroll. More photos are optional.')
                : t('At least {{min}} are needed.', { min: MIN_CAPTURES })}
          </p>
          <ul className="mt-4 grid grid-cols-5 gap-2 md:grid-cols-3">
            {captures.map((capture, index) => (
              <li key={capture.id} className="relative">
                <img
                  src={capture.src}
                  alt={t('Capture {{number}}', { number: index + 1 })}
                  className="aspect-square w-full rounded-lg object-cover"
                />
                <button
                  type="button"
                  disabled={isEnrolling}
                  onClick={() =>
                    setCaptures((current) => current.filter((item) => item.id !== capture.id))
                  }
                  className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-md bg-gray-950/70 text-white hover:bg-gray-950 pointer-coarse:h-9 pointer-coarse:w-9"
                  aria-label={t('Remove image {{number}}', { number: index + 1 })}
                >
                  <XMarkIcon className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
            {Array.from({ length: MAX_CAPTURES - captures.length }, (_, index) => {
              const number = captures.length + index + 1;
              return (
                <li
                  key={`empty-${number}`}
                  aria-hidden="true"
                  className="flex aspect-square items-center justify-center rounded-lg border border-dashed border-gray-300 text-sm tabular-nums text-gray-500"
                >
                  {number}
                </li>
              );
            })}
          </ul>
          <ul className="mt-5 list-disc space-y-1.5 pl-5 text-sm text-gray-600">
            <li>{t('Use even lighting and keep the camera steady.')}</li>
            <li>{t('Only one person should be in the picture.')}</li>
          </ul>
          {user.enrolled_at !== null && (
            <p className="mt-5 border-t border-border pt-4 text-sm text-gray-600">
              {t('This replaces the photos enrolled on {{date}}.', {
                date: formatShortDate(user.enrolled_at),
              })}
            </p>
          )}
        </div>
      </div>
      <ModalFooter className="sm:mt-6">
        <Button type="button" variant="secondary" onClick={onClose}>
          {t('Cancel')}
        </Button>
        <Button
          type="button"
          variant={isReady ? 'primary' : 'secondary'}
          onClick={() => void handleEnroll()}
          disabled={!isReady}
          isLoading={isEnrolling}
          loadingText={t('Enrolling')}
        >
          {t('Enroll face')}
        </Button>
      </ModalFooter>
    </>
  );
}

export function EnrollmentModal({ isOpen, user, ...session }: EnrollmentModalProps) {
  if (user === null) {
    return null;
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={session.onClose}
      title={t('Enroll {{name}}', { name: user.name })}
      description={
        [user.external_id, user.current_unit?.name].filter(Boolean).join(', ') || undefined
      }
      size="full"
    >
      <EnrollmentSession key={user.id} user={user} {...session} />
    </Modal>
  );
}

export default EnrollmentModal;

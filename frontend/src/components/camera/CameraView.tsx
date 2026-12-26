import { forwardRef, useEffect, useImperativeHandle } from 'react';
import { ArrowPathRoundedSquareIcon, VideoCameraSlashIcon } from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/ui/Loading';
import { useCamera } from '@/hooks/useCamera';
import { translate as t } from '@/i18n';

export interface CameraViewHandle {
  captureFrame: () => string | null;
}

interface CameraViewProps {
  showGuide?: boolean;
  autoStart?: boolean;
  className?: string;
  initialFacing?: 'user' | 'environment';
  /** Instruction over the live picture. Defaults to asking for a face inside the frame. */
  hint?: string;
}

/** Everything inside scales with the view itself, from an enrollment dialog to a wall kiosk. */
export const CameraView = forwardRef<CameraViewHandle, CameraViewProps>(
  (
    { showGuide = true, autoStart = true, className = '', initialFacing = 'user', hint },
    ref
  ) => {
    const {
      videoRef,
      isLoading,
      isReady,
      error,
      facing,
      hasMultipleCameras,
      startCamera,
      captureFrame,
      switchCamera,
    } = useCamera({ initialFacing });

    useImperativeHandle(ref, () => ({ captureFrame }), [captureFrame]);

    useEffect(() => {
      if (autoStart) {
        void startCamera();
      }
    }, [autoStart, startCamera]);

    return (
      <div className={`@container relative overflow-hidden rounded-xl bg-gray-900 ${className}`}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          aria-label={t('Live camera preview')}
          className={`h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''} ${
            error === null ? '' : 'invisible'
          }`}
        />

        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
            <Loading size="lg" text={t('Starting camera')} color="gray" className="[&_p]:text-gray-200" />
          </div>
        )}

        {error !== null && (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-4 overflow-y-auto p-6 text-center text-white @3xl:gap-6"
          >
            <VideoCameraSlashIcon
              className="h-12 w-12 shrink-0 text-gray-300 @3xl:h-24 @3xl:w-24"
              aria-hidden="true"
            />
            <p className="max-w-[24ch] text-lg font-medium text-balance @xl:text-2xl @3xl:text-4xl">
              {t(error)}
            </p>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="@3xl:min-h-16 @3xl:px-10 @3xl:text-2xl"
              onClick={() => void startCamera()}
            >
              {t('Try again')}
            </Button>
          </div>
        )}

        {isReady && showGuide && (
          <>
            <div className="face-guide" aria-hidden="true">
              <div className="face-guide-frame" />
            </div>
            <div
              role="status"
              className="absolute inset-x-0 bottom-3 flex justify-center px-3 @3xl:bottom-8"
            >
              <p className="rounded-lg bg-gray-950/80 px-3 py-1.5 text-center text-sm font-medium text-white @3xl:rounded-xl @3xl:px-6 @3xl:py-3 @3xl:text-3xl">
                {hint ?? t('Keep your face inside the frame')}
              </p>
            </div>
          </>
        )}

        {hasMultipleCameras && isReady && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => void switchCamera()}
            className="absolute right-3 top-3 min-h-11 min-w-11 bg-gray-950/70 px-2 text-white hover:bg-gray-950 hover:text-white active:bg-gray-950"
            aria-label={t('Switch camera')}
          >
            <ArrowPathRoundedSquareIcon className="h-6 w-6" aria-hidden="true" />
          </Button>
        )}
      </div>
    );
  }
);

CameraView.displayName = 'CameraView';

export default CameraView;

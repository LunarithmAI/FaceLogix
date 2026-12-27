import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

export type CameraFacing = 'user' | 'environment';

interface UseCameraOptions {
  initialFacing?: CameraFacing;
  width?: number;
  height?: number;
}

interface UseCameraReturn {
  videoRef: RefObject<HTMLVideoElement | null>;
  isLoading: boolean;
  isReady: boolean;
  error: string | null;
  facing: CameraFacing;
  hasMultipleCameras: boolean;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  captureFrame: () => string | null;
  switchCamera: () => Promise<void>;
}

function cameraErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Camera permission was denied. Allow camera access and try again.';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return 'No usable camera was found on this device.';
  }
  return error instanceof Error && error.message !== '' ? error.message : 'Camera access failed.';
}

function waitForMetadata(video: HTMLVideoElement): Promise<void> {
  if (video.readyState >= HTMLMediaElement.HAVE_METADATA) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const cleanUp = () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('error', handleVideoError);
    };
    const handleLoadedMetadata = () => {
      cleanUp();
      resolve();
    };
    const handleVideoError = () => {
      cleanUp();
      reject(new Error('Camera video could not be loaded.'));
    };
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('error', handleVideoError);
  });
}

export function useCamera(options: UseCameraOptions = {}): UseCameraReturn {
  const { initialFacing = 'user', width = 640, height = 480 } = options;
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const facingRef = useRef<CameraFacing>(initialFacing);
  const configuredFacingRef = useRef<CameraFacing>(initialFacing);
  const isActiveRef = useRef(false);
  // Every open or stop invalidates the requests before it, so a slow one cannot leave a second
  // stream running behind the visible one.
  const requestRef = useRef(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [facing, setFacing] = useState<CameraFacing>(initialFacing);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const releaseStream = useCallback(() => {
    requestRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current !== null) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    isActiveRef.current = false;
    releaseStream();
    setIsReady(false);
    setIsLoading(false);
  }, [releaseStream]);

  const openCamera = useCallback(
    async (targetFacing: CameraFacing) => {
      releaseStream();
      const request = requestRef.current;
      const isStale = () => request !== requestRef.current;
      isActiveRef.current = true;
      facingRef.current = targetFacing;
      setFacing(targetFacing);
      setIsReady(false);

      if (!navigator.mediaDevices?.getUserMedia) {
        setIsLoading(false);
        setError('Camera access requires a secure connection and a supported browser.');
        return;
      }
      setIsLoading(true);
      setError(null);

      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: targetFacing,
            width: { ideal: width },
            height: { ideal: height },
          },
          audio: false,
        });
        const video = videoRef.current;
        if (isStale() || video === null) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = mediaStream;
        // Unplugged, or taken over by the system: say so instead of freezing on the last frame.
        mediaStream.getVideoTracks()[0]?.addEventListener('ended', () => {
          if (isStale()) return;
          releaseStream();
          setIsReady(false);
          setIsLoading(false);
          setError('The camera was disconnected. Reconnect it, then try again.');
        });
        video.srcObject = mediaStream;
        await waitForMetadata(video);
        await video.play();
        if (isStale()) return;
        setIsReady(true);
        setIsLoading(false);
      } catch (caughtError) {
        if (isStale()) return;
        releaseStream();
        setIsLoading(false);
        setError(cameraErrorMessage(caughtError));
        return;
      }

      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (isStale()) return;
        setHasMultipleCameras(devices.filter((device) => device.kind === 'videoinput').length > 1);
      } catch {
        // Without a device list the camera still works; only the switch button stays hidden.
      }
    },
    [height, releaseStream, width]
  );

  const startCamera = useCallback(() => openCamera(facingRef.current), [openCamera]);

  const switchCamera = useCallback(
    () => openCamera(facingRef.current === 'user' ? 'environment' : 'user'),
    [openCamera]
  );

  // An administrator can change the configured camera while the kiosk is running.
  useEffect(() => {
    if (configuredFacingRef.current === initialFacing) return;
    configuredFacingRef.current = initialFacing;
    facingRef.current = initialFacing;
    if (isActiveRef.current) {
      void openCamera(initialFacing);
    }
  }, [initialFacing, openCamera]);

  const captureFrame = useCallback((): string | null => {
    const video = videoRef.current;
    if (
      video === null ||
      streamRef.current === null ||
      !isReady ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
      return null;
    }

    const scale = Math.min(1, width / video.videoWidth, height / video.videoHeight);
    const captureWidth = Math.max(1, Math.floor(video.videoWidth * scale));
    const captureHeight = Math.max(1, Math.floor(video.videoHeight * scale));
    const canvas = canvasRef.current ?? document.createElement('canvas');
    canvasRef.current = canvas;
    canvas.width = captureWidth;
    canvas.height = captureHeight;
    const context = canvas.getContext('2d');
    if (context === null) {
      return null;
    }
    if (facing === 'user') {
      context.translate(captureWidth, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0, captureWidth, captureHeight);
    return canvas.toDataURL('image/jpeg', 0.9);
  }, [facing, height, isReady, width]);

  useEffect(() => stopCamera, [stopCamera]);

  return {
    videoRef,
    isLoading,
    isReady,
    error,
    facing,
    hasMultipleCameras,
    startCamera,
    stopCamera,
    captureFrame,
    switchCamera,
  };
}

export default useCamera;

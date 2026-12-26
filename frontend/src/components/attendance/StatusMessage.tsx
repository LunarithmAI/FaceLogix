import type { ReactNode } from 'react';
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
} from '@heroicons/react/24/solid';
import type { CheckInResult, CheckStatus } from '@/types/attendance';
import { formatTime } from '@/utils/date';
import { translate as t } from '@/i18n';

type Tone = 'success' | 'warning' | 'danger';

const toneStyles: Record<Tone, string> = {
  success: 'bg-green-700 text-white',
  warning: 'bg-yellow-500 text-gray-950',
  danger: 'bg-red-700 text-white',
};

const toneIcons: Record<Tone, typeof CheckCircleIcon> = {
  success: CheckCircleIcon,
  warning: ExclamationTriangleIcon,
  danger: XCircleIcon,
};

interface StatusPanelProps {
  tone: Tone;
  title: string;
  children?: ReactNode;
  className?: string;
}

/**
 * A result meant to be read from a couple of metres away. Sizes follow the panel's container,
 * so the parent must be a size container.
 */
export function StatusPanel({ tone, title, children, className = '' }: StatusPanelProps) {
  const Icon = toneIcons[tone];
  return (
    <div
      role={tone === 'success' ? 'status' : 'alert'}
      aria-live={tone === 'success' ? 'polite' : 'assertive'}
      className={`flex flex-col justify-center gap-[3cqi] px-[6cqi] py-[5cqi] motion-safe:animate-fade-in ${toneStyles[tone]} ${className}`}
    >
      <div className="flex items-center gap-[2.5cqi]">
        <Icon className="size-[11cqi] shrink-0" aria-hidden="true" />
        <h2 className="text-[7.5cqi] font-semibold leading-[1.1]">{title}</h2>
      </div>
      {children}
    </div>
  );
}

type FailureStatus = Exclude<CheckStatus, 'success' | 'failed'>;

// The API's own sentences are English only and some carry the person's name, so the kiosk
// says what to do next in its own translatable words.
const failures: Record<FailureStatus, { tone: Tone; title: string; guidance: string }> = {
  already_checked_in: {
    tone: 'warning',
    title: 'Already checked in',
    guidance: 'Your check-in for this shift is already recorded.',
  },
  already_checked_out: {
    tone: 'warning',
    title: 'Already checked out',
    guidance: 'Your check-out for this shift is already recorded.',
  },
  not_checked_in: {
    tone: 'warning',
    title: 'No check-in yet',
    guidance: 'You have not checked in for this shift. Check in first.',
  },
  low_quality: {
    tone: 'warning',
    title: 'Picture not clear enough',
    guidance: 'Move into even light, hold still, then try again.',
  },
  no_face_detected: {
    tone: 'warning',
    title: 'No face found',
    guidance: 'Put your face inside the frame, then try again.',
  },
  multiple_faces: {
    tone: 'warning',
    title: 'More than one face',
    guidance: 'Only one person can be in the picture. Try again on your own.',
  },
  not_recognized: {
    tone: 'danger',
    title: 'Face not recognized',
    guidance: 'Look straight at the camera and try again. If it keeps failing, ask an administrator.',
  },
  ambiguous_face: {
    tone: 'danger',
    title: 'Matched more than one person',
    guidance: 'Ask an administrator to check your face enrollment.',
  },
  spoof_detected: {
    tone: 'danger',
    title: 'Could not confirm a live person',
    guidance: 'Stand in front of the camera yourself and try again. Photos and screens are not accepted.',
  },
  invalid_image: {
    tone: 'danger',
    title: 'Picture could not be read',
    guidance: 'Hold still, then try again.',
  },
};

interface StatusMessageProps {
  result: CheckInResult;
  className?: string;
}

export function StatusMessage({ result, className }: StatusMessageProps) {
  if (result.status === 'success') {
    return (
      <StatusPanel
        tone="success"
        title={result.check_type === 'check_out' ? t('Checked out') : t('Checked in')}
        className={className}
      >
        <div className="flex items-center gap-[4cqi] landscape:flex-col landscape:items-start landscape:gap-[3cqi]">
          {result.timestamp && (
            <time
              dateTime={result.timestamp}
              className="proportional-nums! text-[20cqi] font-semibold leading-none tracking-tighter landscape:text-[min(33cqi,22vh)]"
            >
              {formatTime(result.timestamp)}
            </time>
          )}
          {result.user_name && (
            <p className="text-[6.5cqi] font-semibold leading-[1.15] text-balance landscape:text-[8.5cqi]">
              {result.user_name}
            </p>
          )}
        </div>
      </StatusPanel>
    );
  }

  const failure =
    result.status === 'failed'
      ? { tone: 'danger' as const, title: 'Attendance not recorded', guidance: result.message }
      : failures[result.status];
  return (
    <StatusPanel tone={failure.tone} title={t(failure.title)} className={className}>
      {result.user_name && (
        <p className="text-[6.5cqi] font-semibold leading-[1.15] text-balance landscape:text-[8.5cqi]">
          {result.user_name}
        </p>
      )}
      <p className="text-[5.25cqi] leading-snug">{t(failure.guidance)}</p>
    </StatusPanel>
  );
}

export default StatusMessage;

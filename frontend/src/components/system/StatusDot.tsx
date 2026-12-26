import type { ReactNode } from 'react';

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral';

const toneStyles: Record<StatusTone, { dot: string; text: string }> = {
  success: { dot: 'bg-green-600', text: 'text-green-700' },
  warning: { dot: 'bg-yellow-500', text: 'text-yellow-700' },
  danger: { dot: 'bg-red-600', text: 'text-red-700' },
  neutral: { dot: 'border-2 border-gray-400', text: 'text-gray-600' },
};

/** System status as a dot plus words; the hollow dot means there is no signal to judge. */
export function StatusDot({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  const styles = toneStyles[tone];
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap font-medium ${styles.text}`}>
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${styles.dot}`} aria-hidden="true" />
      {children}
    </span>
  );
}

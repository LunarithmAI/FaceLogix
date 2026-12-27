import type { ReactNode } from 'react';

export type MetricTone = 'default' | 'success' | 'warning' | 'danger';

export interface MetricItem {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  /** Only for figures that are themselves an attendance status. */
  tone?: MetricTone;
}

const toneStyles: Record<MetricTone, string> = {
  default: 'text-gray-900',
  success: 'text-green-700',
  warning: 'text-yellow-700',
  danger: 'text-red-700',
};

const columnStyles: Record<number, string> = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
  5: 'max-lg:[&>:last-child]:col-span-2 lg:grid-cols-5',
};

interface MetricStripProps {
  items: MetricItem[];
  /** Drop the outer frame when the strip already sits inside a Card. */
  bare?: boolean;
  className?: string;
}

/** Related figures in one ruled strip, so they read as a set instead of as separate cards. */
export function MetricStrip({ items, bare = false, className = '' }: MetricStripProps) {
  return (
    <dl
      className={`grid grid-cols-2 gap-px overflow-hidden bg-border ${columnStyles[items.length] ?? 'sm:grid-cols-4'} ${
        bare ? 'border-b border-border' : 'rounded-xl border border-border'
      } ${className}`}
    >
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 flex-col bg-surface px-5 py-4">
          <dt className="text-sm text-gray-500">{item.label}</dt>
          <dd
            className={`mt-1 text-2xl font-semibold tracking-tight ${toneStyles[item.tone ?? 'default']}`}
          >
            {item.value}
          </dd>
          {item.hint !== undefined && <dd className="mt-1 text-sm text-gray-500">{item.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

export default MetricStrip;

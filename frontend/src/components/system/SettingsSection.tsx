import { useId } from 'react';
import type { ReactNode } from 'react';

interface SettingsSectionProps {
  title: string;
  description: string;
  children: ReactNode;
}

/** Heading and explanation on the left, controls on the right, stacked on narrow screens. */
export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="grid gap-x-10 gap-y-5 p-5 sm:p-6 lg:grid-cols-[15rem_minmax(0,1fr)] 2xl:grid-cols-[18rem_minmax(0,1fr)]"
    >
      <div>
        <h2 id={headingId} className="font-semibold">
          {title}
        </h2>
        <p className="mt-1 max-w-prose text-sm text-gray-500">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

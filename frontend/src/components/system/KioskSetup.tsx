import { Card } from '@/components/ui/Card';
import { translate as t } from '@/i18n';

/** Mirrors the wording on the sign-in page, so the steps match what the installer sees. */
export function KioskSignInSteps({ includeAdd = false }: { includeAdd?: boolean }) {
  const steps = [
    ...(includeAdd ? [t('Add the device here to get its device ID and one-time secret.')] : []),
    t('Open {{url}} in the browser on the kiosk.', { url: `${window.location.origin}/login` }),
    t('Choose the "{{tab}}" tab and enter the device ID and secret.', { tab: t('Kiosk sign in') }),
    t('Select "{{button}}" and allow camera access.', { button: t('Open kiosk') }),
  ];

  return (
    <ol className="space-y-2.5 text-sm text-gray-600">
      {steps.map((step, index) => (
        <li key={step} className="flex gap-3">
          <span className="w-4 shrink-0 text-right font-semibold tabular-nums text-gray-900" aria-hidden="true">
            {index + 1}
          </span>
          <span className="min-w-0 break-words">{step}</span>
        </li>
      ))}
    </ol>
  );
}

export function KioskSetupPanel() {
  return (
    <Card padding="none" className="divide-y divide-border">
      <section className="p-5">
        <h2 className="mb-3 font-semibold">{t('Set up a kiosk')}</h2>
        <KioskSignInSteps includeAdd />
      </section>
      <section className="p-5">
        <h2 className="mb-2 font-semibold">{t('If a kiosk goes quiet')}</h2>
        <div className="space-y-2.5 text-sm text-gray-600">
          <p>
            {t(
              'A kiosk reports in every minute while its check-in screen is open. After 5 minutes of silence it is marked as not responding, and after an hour as offline.'
            )}
          </p>
          <p>
            {t('Check that it is switched on, connected to the network and still showing the check-in screen.')}
          </p>
          <p>
            {t(
              'If it shows the sign-in page, sign in again with its device ID and secret. If the secret is lost, regenerate it from the device menu.'
            )}
          </p>
        </div>
      </section>
    </Card>
  );
}

import { useMutation } from '@tanstack/react-query';
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/Button';
import { reportsApi } from '@/services/reports';
import { translate as t } from '@/i18n';

interface ExportButtonProps {
  fromDate: string;
  toDate: string;
  filePrefix: string;
  label?: string;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}

export function ExportButton({
  fromDate,
  toDate,
  filePrefix,
  label = t('Export CSV'),
  variant = 'secondary',
  disabled = false,
}: ExportButtonProps) {
  const exportMutation = useMutation({
    mutationFn: () =>
      reportsApi.exportReport({ from_date: fromDate, to_date: toDate, format: 'csv' }),
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${filePrefix}_${fromDate}_${toDate}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
    },
  });

  return (
    <div className="flex flex-col items-end gap-1.5">
      <Button
        type="button"
        variant={variant}
        disabled={disabled}
        className="w-full sm:w-auto"
        leftIcon={<ArrowDownTrayIcon className="h-5 w-5" aria-hidden="true" />}
        onClick={() => exportMutation.mutate()}
        isLoading={exportMutation.isPending}
        loadingText={t('Exporting')}
      >
        {label}
      </Button>
      {exportMutation.error !== null && (
        <p role="alert" className="text-sm text-red-700">
          {t(exportMutation.error.message)}
        </p>
      )}
    </div>
  );
}

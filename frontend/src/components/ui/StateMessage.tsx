import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { translate as t } from '@/i18n';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, className = '' }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center px-6 py-12 text-center ${className}`}>
      <p className="font-medium text-gray-900">{title}</p>
      {description !== undefined && (
        <p className="mt-1 max-w-md text-sm text-gray-500">{description}</p>
      )}
      {action !== undefined && <div className="mt-5">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({ message, onRetry, className = '' }: ErrorStateProps) {
  return (
    <div role="alert" className={`flex flex-col items-center px-6 py-12 text-center ${className}`}>
      <p className="font-medium text-red-700">{message}</p>
      {onRetry !== undefined && (
        <Button type="button" variant="secondary" className="mt-5" onClick={onRetry}>
          {t('Try again')}
        </Button>
      )}
    </div>
  );
}

import type { ReactNode } from 'react';
import type { UserRole } from '@/types/roles';
import { translate as t } from '@/i18n';

type BadgeVariant = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
type BadgeSize = 'sm' | 'md' | 'lg';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-gray-100 text-gray-700',
  primary: 'bg-primary-50 text-primary-700',
  success: 'bg-green-50 text-green-700',
  warning: 'bg-yellow-50 text-yellow-700',
  danger: 'bg-red-50 text-red-700',
  info: 'bg-primary-50 text-primary-700',
};

const dotVariantStyles: Record<BadgeVariant, string> = {
  default: 'bg-gray-400',
  primary: 'bg-primary-500',
  success: 'bg-green-500',
  warning: 'bg-yellow-500',
  danger: 'bg-red-500',
  info: 'bg-primary-500',
};

const sizeStyles: Record<BadgeSize, string> = {
  sm: 'px-1.5 py-0.5 text-xs',
  md: 'px-2 py-0.5 text-[0.8125rem]',
  lg: 'px-2.5 py-1 text-sm',
};

export function Badge({
  children,
  variant = 'default',
  size = 'md',
  dot = false,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center whitespace-nowrap rounded-md font-medium
        ${variantStyles[variant]}
        ${sizeStyles[size]}
        ${className}
      `}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full mr-1.5 ${dotVariantStyles[variant]}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}

// Status-specific badges for common use cases
export function StatusBadge({ status }: { status: 'active' | 'inactive' | 'pending' }) {
  const config = {
    active: { variant: 'success' as const, label: 'Active' },
    inactive: { variant: 'default' as const, label: 'Inactive' },
    pending: { variant: 'warning' as const, label: 'Pending' },
  };

  const { variant, label } = config[status];

  return (
    <Badge variant={variant} dot>
      {t(label)}
    </Badge>
  );
}

const attendanceStatusVariants: Record<string, BadgeVariant> = {
  on_time: 'success',
  late: 'warning',
  early_departure: 'warning',
  absent: 'danger',
  unscheduled: 'default',
  not_scheduled: 'default',
};

export function AttendanceStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={attendanceStatusVariants[status] ?? 'default'} dot>
      {t(status)}
    </Badge>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const config: Record<UserRole, { variant: BadgeVariant; label: string }> = {
    super_admin: { variant: 'primary', label: 'Super Admin' },
    admin: { variant: 'primary', label: 'Admin' },
    manager: { variant: 'primary', label: 'Manager' },
    member: { variant: 'default', label: 'Member' },
  };

  const { variant, label } = config[role];

  return <Badge variant={variant}>{t(label)}</Badge>;
}

export default Badge;

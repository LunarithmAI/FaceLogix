import { EllipsisHorizontalIcon } from '@heroicons/react/24/outline';
import type { ReactNode } from 'react';
import type { User } from '@/types/user';
import type { UserRole } from '@/types/roles';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DisclosureMenu, disclosureMenuItemClass } from '@/components/ui/DisclosureMenu';
import { Table, TableBody, TableHead, Td, Th, Tr } from '@/components/ui/Table';
import { formatShortDate } from '@/utils/date';
import { formatShiftHours } from '@/utils/timeTrack';
import { translate as t } from '@/i18n';

interface UserTableProps {
  users: User[];
  currentUserId?: string;
  canManageElevatedUsers: boolean;
  onEdit: (user: User) => void;
  onAssign: (user: User) => void;
  onEnrollFace: (user: User) => void;
  onDeactivate: (user: User) => void;
}

const roleLabels: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  manager: 'Manager',
  member: 'Member',
};

function Missing({ children }: { children: ReactNode }) {
  return <span className="text-gray-500">{children}</span>;
}

export function UserTable({
  users,
  currentUserId,
  canManageElevatedUsers,
  onEdit,
  onAssign,
  onEnrollFace,
  onDeactivate,
}: UserTableProps) {
  const actionsFor = (user: User) => {
    if (!user.is_active) {
      return [
        { label: t('Activate'), run: onAssign },
        { label: t('Edit details'), run: onEdit },
      ];
    }
    const actions = [
      { label: t('Edit details'), run: onEdit },
      { label: t('Change unit or shift'), run: onAssign },
      {
        label: user.enrolled_at === null ? t('Enroll face') : t('Enroll face again'),
        run: onEnrollFace,
      },
    ];
    // The API refuses to deactivate the account that is signed in.
    return user.id === currentUserId
      ? actions
      : [...actions, { label: t('Deactivate'), run: onDeactivate, danger: true }];
  };

  return (
    <Table label={t('Users table')}>
      <TableHead>
        <Th>{t('Name')}</Th>
        <Th>{t('External ID')}</Th>
        <Th>{t('Email')}</Th>
        <Th>{t('Role')}</Th>
        <Th>{t('Unit')}</Th>
        <Th>{t('Shift')}</Th>
        <Th>{t('Face enrolled')}</Th>
        <Th className="hidden min-[2200px]:table-cell">{t('Added')}</Th>
        <Th align="right" className="sticky right-0 bg-gray-50">
          <span className="sr-only">{t('Actions')}</span>
        </Th>
      </TableHead>
      <TableBody>
        {users.map((user) => {
          const canManage = canManageElevatedUsers || user.role === 'member';
          return (
            <Tr key={user.id} className="group">
              <Td className="min-w-44 text-gray-900 xl:whitespace-nowrap">
                <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  {canManage ? (
                    <button
                      type="button"
                      onClick={() => onEdit(user)}
                      className="rounded-sm text-left font-medium hover:text-primary-700 hover:underline"
                    >
                      {user.name}
                    </button>
                  ) : (
                    <span className="font-medium">{user.name}</span>
                  )}
                  {!user.is_active && <Badge size="sm">{t('Inactive')}</Badge>}
                  {/* The enrollment column is scrolled out of view on a phone. */}
                  {user.is_active && user.enrolled_at === null && (
                    <Badge variant="warning" size="sm" className="md:hidden">
                      {t('Not enrolled')}
                    </Badge>
                  )}
                </span>
              </Td>
              <Td className="whitespace-nowrap">{user.external_id ?? <Missing>–</Missing>}</Td>
              <Td className="max-w-80 truncate" title={user.email ?? undefined}>
                {user.email ?? <Missing>{t('No email')}</Missing>}
              </Td>
              <Td
                className={`whitespace-nowrap ${user.role === 'member' ? '' : 'font-medium text-gray-900'}`}
              >
                {t(roleLabels[user.role])}
              </Td>
              <Td className="whitespace-nowrap">
                {user.current_unit?.name ?? <Missing>{t('Not assigned')}</Missing>}
              </Td>
              <Td className="whitespace-nowrap">
                {user.current_shift === null ? (
                  <Missing>{t('No shift')}</Missing>
                ) : (
                  <>
                    {user.current_shift.name}{' '}
                    <span className="ml-1 text-gray-500">
                      {formatShiftHours(user.current_shift)}
                    </span>
                  </>
                )}
              </Td>
              <Td className="whitespace-nowrap">
                {user.enrolled_at !== null ? (
                  formatShortDate(user.enrolled_at)
                ) : user.is_active ? (
                  <Badge variant="warning" dot>
                    {t('Not enrolled')}
                  </Badge>
                ) : (
                  <Missing>{t('Not enrolled')}</Missing>
                )}
              </Td>
              <Td className="hidden whitespace-nowrap min-[2200px]:table-cell">
                {formatShortDate(user.created_at)}
              </Td>
              <Td
                align="right"
                className="sticky right-0 whitespace-nowrap bg-surface !py-1.5 group-hover:bg-gray-50"
              >
                {canManage && (
                  <span className="flex min-h-10 items-center justify-end gap-1">
                    {user.is_active && user.enrolled_at === null && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="max-md:hidden"
                        onClick={() => onEnrollFace(user)}
                      >
                        {t('Enroll face')}
                      </Button>
                    )}
                    <DisclosureMenu
                      label={t('Actions for {{name}}', { name: user.name })}
                      width={216}
                      triggerClassName="text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                      trigger={
                        <EllipsisHorizontalIcon className="mx-auto h-5 w-5" aria-hidden="true" />
                      }
                    >
                      {(close) =>
                        actionsFor(user).map((action) => (
                          <button
                            key={action.label}
                            type="button"
                            role="menuitem"
                            className={`${disclosureMenuItemClass} ${'danger' in action ? '!text-red-700 hover:!bg-red-50 focus-visible:!bg-red-50' : ''}`}
                            onClick={() => {
                              close();
                              action.run(user);
                            }}
                          >
                            {action.label}
                          </button>
                        ))
                      }
                    </DisclosureMenu>
                  </span>
                )}
              </Td>
            </Tr>
          );
        })}
      </TableBody>
    </Table>
  );
}

export default UserTable;

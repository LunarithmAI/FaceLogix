import type { RefObject } from 'react';
import { useNavigate } from 'react-router';
import {
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  ChevronDownIcon,
  Cog6ToothIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline';
import { DisclosureMenu, disclosureMenuItemClass } from '@/components/ui/DisclosureMenu';
import { useAuthStore } from '@/stores/authStore';
import { Clock } from '@/components/ui/Clock';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ADMIN_ROLES } from '@/types/roles';
import { translate as t } from '@/i18n';

interface HeaderProps {
  onOpenSidebar: () => void;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
}

export function Header({ onOpenSidebar, menuButtonRef }: HeaderProps) {
  const navigate = useNavigate();
  const session = useAuthStore((state) => state.session);
  const logout = useAuthStore((state) => state.logout);
  const user = session?.kind === 'user' ? session.user : null;

  const isAdmin = user !== null && ADMIN_ROLES.includes(user.role);

  const handleLogout = async () => {
    await logout();
    void navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={onOpenSidebar}
          className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900 lg:hidden"
          aria-label={t('Open navigation')}
          aria-controls="mobile-navigation"
        >
          <Bars3Icon className="h-6 w-6" aria-hidden="true" />
        </button>

        <div className="hidden items-baseline gap-2.5 sm:flex">
          <Clock className="text-base font-semibold text-gray-900" dateClassName="text-sm text-gray-500" />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitcher compact />
          <DisclosureMenu
            label={t('Open account menu')}
            width={224}
            triggerClassName="flex items-center gap-3 px-2 text-left transition-colors hover:bg-gray-100"
            trigger={
              <>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-900 text-sm font-medium text-white">
                  {user?.name.charAt(0).toUpperCase() ?? 'U'}
                </span>
                <span className="hidden sm:block">
                  <span className="block text-sm font-medium text-gray-900">{user?.name}</span>
                  <span className="block text-xs text-gray-500 first-letter:uppercase">
                    {user === null ? '' : t(user.role)}
                  </span>
                </span>
                <ChevronDownIcon className="h-4 w-4 text-gray-500" aria-hidden="true" />
              </>
            }
          >
            {(close) => (
              <>
                <div className="mb-1 border-b border-border px-3 pb-3 pt-2">
                  <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                  <p className="truncate text-sm text-gray-500">{user?.email ?? t('No email')}</p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  className={disclosureMenuItemClass}
                  onClick={() => {
                    close();
                    void navigate('/admin/profile');
                  }}
                >
                  <UserCircleIcon className="mr-3 h-5 w-5 text-gray-500" aria-hidden="true" />
                  {t('Your Profile')}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    role="menuitem"
                    className={disclosureMenuItemClass}
                    onClick={() => {
                      close();
                      void navigate('/admin/settings');
                    }}
                  >
                    <Cog6ToothIcon className="mr-3 h-5 w-5 text-gray-500" aria-hidden="true" />
                    {t('Settings')}
                  </button>
                )}
                <div className="my-1 border-t border-border" />
                <button
                  type="button"
                  role="menuitem"
                  className={`${disclosureMenuItemClass} text-red-600 hover:bg-red-50 focus-visible:bg-red-50`}
                  onClick={() => void handleLogout()}
                >
                  <ArrowRightOnRectangleIcon className="mr-3 h-5 w-5" aria-hidden="true" />
                  {t('Sign out')}
                </button>
              </>
            )}
          </DisclosureMenu>
        </div>
      </div>
    </header>
  );
}

export default Header;

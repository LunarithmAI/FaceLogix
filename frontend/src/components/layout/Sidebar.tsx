import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router';
import {
  BuildingOffice2Icon,
  CalendarDaysIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
  ClockIcon,
  Cog6ToothIcon,
  DeviceTabletIcon,
  HomeIcon,
  UsersIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { BrandMark } from '@/components/ui/BrandMark';
import { translate as t } from '@/i18n';
import { useAuthStore } from '@/stores/authStore';
import { ADMIN_ROLES } from '@/types/roles';

interface NavItem {
  name: string;
  href: string;
  icon: typeof HomeIcon;
  adminOnly?: boolean;
}

interface NavGroup {
  label?: string;
  items: NavItem[];
}

const navigation: NavGroup[] = [
  {
    items: [
      { name: 'Dashboard', href: '/admin', icon: HomeIcon },
      { name: 'Attendance', href: '/admin/attendance', icon: ClipboardDocumentListIcon },
      { name: 'Reports', href: '/admin/reports', icon: ChartBarIcon },
    ],
  },
  {
    label: 'Workforce',
    items: [
      { name: 'Users', href: '/admin/users', icon: UsersIcon },
      { name: 'Units', href: '/admin/units', icon: BuildingOffice2Icon },
      { name: 'Shifts', href: '/admin/shifts', icon: ClockIcon },
      { name: 'Calendar', href: '/admin/calendar', icon: CalendarDaysIcon },
    ],
  },
  {
    label: 'System',
    items: [
      { name: 'Devices', href: '/admin/devices', icon: DeviceTabletIcon, adminOnly: true },
      { name: 'Settings', href: '/admin/settings', icon: Cog6ToothIcon, adminOnly: true },
    ],
  },
];

interface SidebarProps {
  isMobileOpen: boolean;
  onClose: () => void;
}

function NavigationContent({ onNavigate }: { onNavigate?: () => void }) {
  const session = useAuthStore((state) => state.session);
  const isAdmin =
    session?.kind === 'user' && ADMIN_ROLES.includes(session.user.role);
  const groups = navigation
    .map((group) => ({ ...group, items: group.items.filter((item) => !item.adminOnly || isAdmin) }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      <div className="flex h-16 shrink-0 items-center gap-3 px-5">
        <BrandMark />
        <span className="text-lg font-semibold tracking-tight text-white">FaceLogix</span>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label={t('Administration')}>
        {groups.map((group) => (
          <div key={group.items[0].href}>
            {group.label !== undefined && (
              <p className="mb-1.5 px-3 text-[0.8125rem] text-gray-400">{t(group.label)}</p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.href}
                  end={item.href === '/admin'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex min-h-10 items-center gap-3 rounded-lg px-3 text-[0.9375rem] font-medium transition-colors duration-150 focus-visible:outline-white pointer-coarse:min-h-11 ${
                      isActive
                        ? 'bg-white/12 text-white'
                        : 'text-gray-300 hover:bg-white/6 hover:text-white'
                    }`
                  }
                >
                  <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  {t(item.name)}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
    </>
  );
}

export function Sidebar({ isMobileOpen, onClose }: SidebarProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isMobileOpen) {
      return;
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => closeButtonRef.current?.focus());
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isMobileOpen, onClose]);

  return (
    <>
      <aside className="fixed inset-y-0 hidden w-60 flex-col bg-gray-900 lg:flex">
        <NavigationContent />
      </aside>

      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-950/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        id="mobile-navigation"
        aria-label={t('Mobile navigation')}
        aria-hidden={!isMobileOpen}
        inert={!isMobileOpen}
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] transform flex-col bg-gray-900 transition-transform duration-200 motion-reduce:transition-none lg:hidden ${
          isMobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          className="absolute right-2 top-2 flex min-h-11 min-w-11 items-center justify-center rounded-lg text-gray-300 hover:bg-white/6 hover:text-white focus-visible:outline-white"
          aria-label={t('Close navigation')}
        >
          <XMarkIcon className="h-6 w-6" aria-hidden="true" />
        </button>
        <NavigationContent onNavigate={onClose} />
      </aside>
    </>
  );
}

export default Sidebar;

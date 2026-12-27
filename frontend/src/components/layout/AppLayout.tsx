import { useCallback, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { translate as t } from '@/i18n';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeSidebar = useCallback(() => {
    setIsMobileSidebarOpen(false);
    requestAnimationFrame(() => menuButtonRef.current?.focus());
  }, []);

  return (
    <div className="min-h-screen bg-surface-muted text-foreground">
      <a
        href="#main-content"
        className="fixed left-4 top-4 z-[80] -translate-y-24 rounded-lg bg-white px-4 py-2 font-medium text-primary-700 focus:translate-y-0"
      >
        {t('Skip to content')}
      </a>
      <Sidebar isMobileOpen={isMobileSidebarOpen} onClose={closeSidebar} />
      <div className="lg:pl-60">
        <Header
          menuButtonRef={menuButtonRef}
          onOpenSidebar={() => setIsMobileSidebarOpen(true)}
        />
        <main id="main-content" tabIndex={-1} className="p-4 sm:p-6 lg:px-8 lg:pb-12 lg:pt-7">
          <div className="mx-auto max-w-[122rem]">{children}</div>
        </main>
      </div>
    </div>
  );
}

export default AppLayout;

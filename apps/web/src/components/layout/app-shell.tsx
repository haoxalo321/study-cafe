import type { CurrentUser } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { CurrentUserProvider } from '@/lib/auth/current-user-context';
import { AppHeader } from './app-header';
import { BrandMark, CopyrightNote, SidebarFooter } from './brand';
import { HeaderContext } from './header-context';
import { KeyboardShortcuts } from './keyboard-shortcuts';
import { MobileNav } from './mobile-nav';
import { NavigationHistoryProvider } from './navigation-history';
import { NavLinks } from './nav-links';
import { PageGuard } from './page-guard';
import { StripeBar } from './stripe-bar';
import { UserMenu } from './user-menu';

/**
 * < 1024px: menu bên ẩn, mở bằng ngăn kéo (`MobileNav`), nội dung hết chiều ngang.
 * Khi in chỉ giữ nội dung trang.
 */
const SIDEBAR =
  'bg-sidebar text-sidebar-foreground app-sidebar fixed inset-y-0 left-0 hidden w-64 flex-col lg:flex print:hidden';
const MAIN = 'bg-canvas flex min-h-screen min-w-0 flex-col lg:pl-64 print:min-h-0 print:bg-white print:pl-0';
const HEADER = 'sticky top-0 z-20 flex h-16 items-center gap-2 border-b px-3 sm:px-6 lg:px-8 print:hidden';
const CONTENT = 'mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8';
/** Đích của link "Bỏ qua tới nội dung chính" (WCAG 2.2 — 2.4.1 Bypass Blocks). */
const MAIN_CONTENT_ID = 'main-content';
const SKIP_LINK =
  'bg-primary text-primary-foreground sr-only z-50 rounded-md text-sm font-medium shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-4 focus:py-2';

function Sidebar({ children }: { children?: ReactNode }) {
  return (
    <aside className={SIDEBAR}>
      <div className="border-sidebar-border flex h-16 shrink-0 items-center border-b px-4 pt-1">
        <BrandMark />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-5">{children}</div>
      <SidebarFooter />
    </aside>
  );
}

export function AppShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  const t = useTranslations('nav');
  return (
    <CurrentUserProvider user={user}>
      <NavigationHistoryProvider>
        <StripeBar className="stripe-bar-thin fixed inset-x-0 top-0 z-30 print:hidden" />
        <a href={`#${MAIN_CONTENT_ID}`} className={SKIP_LINK}>
          {t('skip')}
        </a>
        <Sidebar>
          <NavLinks />
        </Sidebar>
        <div className={MAIN}>
          <AppHeader className={`${HEADER} bg-background`}>
            <MobileNav />
            <HeaderContext />
            <UserMenu user={user} />
          </AppHeader>
          <main
            id={MAIN_CONTENT_ID}
            tabIndex={-1}
            className={`${CONTENT} outline-none print:max-w-none print:p-0`}
          >
            <PageGuard>{children}</PageGuard>
          </main>
          <KeyboardShortcuts />
          <footer className="mx-auto w-full max-w-7xl border-t px-4 py-4 sm:px-6 lg:px-8 print:hidden">
            <CopyrightNote />
          </footer>
        </div>
      </NavigationHistoryProvider>
    </CurrentUserProvider>
  );
}

export function AppShellSkeleton() {
  return (
    <div aria-busy="true">
      <Sidebar />
      <div className={MAIN}>
        <header className={`${HEADER} bg-background`} />
        <main className={`${CONTENT} space-y-4`}>
          <div className="bg-muted h-8 w-64 max-w-full animate-pulse rounded-md" />
          <div className="bg-background h-72 animate-pulse rounded-xl border" />
        </main>
      </div>
    </div>
  );
}

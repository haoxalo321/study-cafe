import { Suspense } from 'react';
import { AppShellSkeleton } from '@/components/layout/app-shell';
import { SessionGate } from '@/components/layout/session-gate';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

/** Mọi trang cần đăng nhập: khung tải trước, nội dung chờ xác thực phiên. */
export default function AppLayout({ children }: LayoutProps<'/[locale]'>) {
  return (
    <MessagesProvider labels={['role']}>
      <Suspense fallback={<AppShellSkeleton />}>
        <SessionGate>{children}</SessionGate>
      </Suspense>
    </MessagesProvider>
  );
}

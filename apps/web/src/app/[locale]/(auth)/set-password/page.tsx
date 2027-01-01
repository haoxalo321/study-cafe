import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AuthShell } from '@/components/layout/auth-shell';
import { SetPasswordView } from '@/features/auth';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

/** Địa chỉ trang này chứa mã đặt mật khẩu: không để máy tìm kiếm lưu, không gửi kèm khi sang trang khác. */
export const metadata: Metadata = { referrer: 'no-referrer', robots: { index: false, follow: false } };

export default async function SetPasswordPage() {
  const t = await getTranslations('auth.setPassword');
  return (
    <MessagesProvider namespaces={['auth']}>
      <AuthShell title={t('title')}>
        <SetPasswordView />
      </AuthShell>
    </MessagesProvider>
  );
}

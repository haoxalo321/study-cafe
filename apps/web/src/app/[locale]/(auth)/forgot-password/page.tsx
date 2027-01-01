import { getTranslations } from 'next-intl/server';
import { AuthShell } from '@/components/layout/auth-shell';
import { ForgotPasswordForm } from '@/features/auth';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

export default async function ForgotPasswordPage() {
  const t = await getTranslations('auth.forgot');
  return (
    <MessagesProvider namespaces={['auth']}>
      <AuthShell title={t('title')}>
        <ForgotPasswordForm />
      </AuthShell>
    </MessagesProvider>
  );
}

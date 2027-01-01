import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { AuthShell } from '@/components/layout/auth-shell';
import { QUERY_PARAM } from '@/config/routes';
import { LoginForm } from '@/features/auth';
import { getCurrentUser } from '@/lib/auth/current-user';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

export default async function LoginPage({ searchParams }: PageProps<'/[locale]/login'>) {
  const t = await getTranslations('auth.login');
  return (
    <MessagesProvider namespaces={['auth']}>
      <AuthShell title={t('title')}>
        <Suspense fallback={null}>
          <LoginFormWithNext searchParams={searchParams} />
        </Suspense>
      </AuthShell>
    </MessagesProvider>
  );
}

async function LoginFormWithNext({ searchParams }: Pick<PageProps<'/[locale]/login'>, 'searchParams'>) {
  const [{ [QUERY_PARAM.NEXT]: next }, user] = await Promise.all([searchParams, getCurrentUser()]);
  return <LoginForm next={typeof next === 'string' ? next : null} signedIn={user} />;
}

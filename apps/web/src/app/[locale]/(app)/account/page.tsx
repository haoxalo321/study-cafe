import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/common/page-header';
import { LocaleSwitch } from '@/components/layout/locale-switch';
import { MyAccount } from '@/features/auth';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

export default async function MyAccountPage() {
  const t = await getTranslations('auth.account');
  return (
    <MessagesProvider namespaces={['auth']} labels={['role']}>
      <PageHeader title={t('title')} actions={<LocaleSwitch signedIn />} />
      <MyAccount />
    </MessagesProvider>
  );
}

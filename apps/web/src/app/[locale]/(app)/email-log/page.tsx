import { EmailLogList } from '@/features/email-log';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

export default function EmailLogPage() {
  return (
    <MessagesProvider namespaces={['email-log']} labels={['emailKind', 'emailStatus']}>
      <EmailLogList />
    </MessagesProvider>
  );
}

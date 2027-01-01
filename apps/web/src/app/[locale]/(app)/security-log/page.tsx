import { SecurityLogList } from '@/features/security-log';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

export default function SecurityLogPage() {
  return (
    <MessagesProvider namespaces={['security-log']} labels={['loginFailure', 'securityEvent']}>
      <SecurityLogList />
    </MessagesProvider>
  );
}

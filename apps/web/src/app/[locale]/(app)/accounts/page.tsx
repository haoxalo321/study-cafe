import { AccountList } from '@/features/accounts';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

export default function AccountsPage() {
  return (
    <MessagesProvider namespaces={['accounts']} labels={['accountStatus', 'role']}>
      <AccountList />
    </MessagesProvider>
  );
}

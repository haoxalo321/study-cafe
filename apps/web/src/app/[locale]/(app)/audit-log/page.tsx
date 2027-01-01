import { AuditLogList } from '@/features/audit-log';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

export default function AuditLogPage() {
  return (
    <MessagesProvider namespaces={['audit-log']}>
      <AuditLogList />
    </MessagesProvider>
  );
}

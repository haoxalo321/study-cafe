import { Suspense } from 'react';
import { AUDIT_LABEL_GROUPS, AuditLogDetail } from '@/features/audit-log';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

/** `params` là dữ liệu lúc request → đọc trong <Suspense> (cacheComponents). */
export default function AuditLogDetailPage({ params }: PageProps<'/[locale]/audit-log/[id]'>) {
  return (
    <MessagesProvider namespaces={['audit-log']} labels={AUDIT_LABEL_GROUPS}>
      <Suspense>
        <Detail params={params} />
      </Suspense>
    </MessagesProvider>
  );
}

async function Detail({ params }: Pick<PageProps<'/[locale]/audit-log/[id]'>, 'params'>) {
  const { id } = await params;
  return <AuditLogDetail id={id} />;
}

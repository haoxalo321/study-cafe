import { FileQuestion } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { StatusPage } from '@/components/common/status-page';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';

export async function NotFoundPage({ embedded }: { embedded?: boolean }) {
  const t = await getTranslations('app.notFound');
  return (
    <StatusPage
      embedded={embedded}
      icon={FileQuestion}
      code="404"
      title={t('title')}
      description={t('description')}
      actions={
        <Button asChild>
          <Link href={ROUTES.HOME}>{t('home')}</Link>
        </Button>
      }
    />
  );
}

'use client';

import { ServerCrash } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { StatusPage } from '@/components/common/status-page';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';

/** Lỗi không lường trước khi dựng trang. Mã `digest` giúp đối chiếu log máy chủ khi người dùng báo lỗi. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations('app.error');
  const digest = error instanceof Error && 'digest' in error ? String(error.digest) : undefined;
  return (
    <StatusPage
      icon={ServerCrash}
      title={t('title')}
      description={
        <>
          {t('description')}
          {digest && <span className="mt-2 block font-mono text-xs">{t('code', { digest })}</span>}
        </>
      }
      actions={
        <>
          <Button onClick={() => retry()}>{t('retry')}</Button>
          {/* Thẻ <a> (tải lại toàn trang) thay vì Link: thoát hẳn trạng thái lỗi phía client. */}
          <Button variant="outline" asChild>
            <a href={ROUTES.HOME}>{t('home')}</a>
          </Button>
        </>
      }
    />
  );
}

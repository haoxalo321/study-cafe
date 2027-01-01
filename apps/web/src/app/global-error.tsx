'use client';

import { DEFAULT_LOCALE } from '@cafe/shared';
import { NextIntlClientProvider, useTranslations } from 'next-intl';
import { APP_NAME } from '@/components/layout/brand';
import app from '../../messages/vi/app.json';
import ErrorPage from './[locale]/error';
import './globals.css';

/** Lỗi ở chính root layout: trang này thay cả layout nên tự dựng <html>, nạp CSS và tự mang câu. */
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang={DEFAULT_LOCALE}>
      <body>
        <NextIntlClientProvider locale={DEFAULT_LOCALE} messages={{ app }}>
          <Title />
          <ErrorPage {...props} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

function Title() {
  const t = useTranslations('app.error');
  return <title>{`${t('title')} - ${APP_NAME}`}</title>;
}

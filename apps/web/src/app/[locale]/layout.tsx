import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import localFont from 'next/font/local';
import { APP_NAME } from '@/components/layout/brand';
import { ENABLED_LOCALES } from '@/lib/i18n/enabled-locales';
import { MessagesProvider } from '@/lib/i18n/messages-provider';
import { Providers } from './providers';
import '../globals.css';

/** Inter bản variable, đã cắt còn Latin + tiếng Việt, lưu trong repo (giấy phép OFL). */
const bodyFont = localFont({
  src: '../fonts/InterVariable-vi.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-inter',
  display: 'swap',
});

/** Dựng sẵn khung trang cho từng ngôn ngữ đang bật. */
export function generateStaticParams() {
  return ENABLED_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('app');
  return {
    title: `${APP_NAME} - ${t('tagline')}`,
    description: t('description'),
  };
}

export default async function RootLayout({ children }: LayoutProps<'/[locale]'>) {
  return (
    <html lang={await getLocale()} className={bodyFont.variable}>
      <body>
        <MessagesProvider>
          <Providers>{children}</Providers>
        </MessagesProvider>
      </body>
    </html>
  );
}

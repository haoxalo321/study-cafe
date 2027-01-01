import { LOCALE_FORMAT } from '@cafe/shared';
import { useLocale, useTranslations } from 'next-intl';
import { createFormat, type Format } from '@/lib/format';

const cache = new Map<string, Format>();

/** Ngày, giờ, số theo ngôn ngữ đang chọn. */
export function useFormat(): Format {
  const locale = useLocale();
  const t = useTranslations('common.time');
  let format = cache.get(locale);
  if (!format) cache.set(locale, (format = createFormat(LOCALE_FORMAT[locale], { justNow: t('justNow') })));
  return format;
}

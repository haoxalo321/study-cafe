import { BUSINESS_TIME_ZONE } from '@cafe/shared';
import { locale as localeParam } from 'next/root-params';
import { getRequestConfig } from 'next-intl/server';
import { enabledLocale } from './enabled-locales';
import { loadMessages } from './messages';

/** Ngôn ngữ của trang đang dựng, lấy từ đoạn `[locale]` do `proxy.ts` thêm vào. */
export default getRequestConfig(async () => {
  const locale = enabledLocale(await localeParam());
  return { locale, messages: await loadMessages(locale), timeZone: BUSINESS_TIME_ZONE };
});

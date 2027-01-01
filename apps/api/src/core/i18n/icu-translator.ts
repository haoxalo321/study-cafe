import { Injectable } from '@nestjs/common';
import {
  BUSINESS_TIME_ZONE,
  type Locale,
  LOCALE_FORMAT,
  LOCALES,
  readMessage,
  type Translate,
} from '@cafe/shared';
import { createTranslator } from 'use-intl/core';
import type { TranslatorPort } from '../../common/ports/translator.port.js';
import { MESSAGES } from '../../messages/index.js';

type LooseTranslator = ((key: string, values?: Record<string, string | number>) => string) & {
  has(key: string): boolean;
};

/** `use-intl` không cần React ở máy chủ và đọc cùng cú pháp với web. Dựng một lần cho mỗi ngôn ngữ, không giữ trạng thái. */
function translatorFor(locale: Locale): Translate {
  const t = createTranslator({
    locale: LOCALE_FORMAT[locale],
    messages: MESSAGES[locale],
    timeZone: BUSINESS_TIME_ZONE,
  }) as unknown as LooseTranslator;
  return (key, values) => (t.has(key) ? t(key, values) : null);
}

@Injectable()
export class IcuTranslator implements TranslatorPort {
  private readonly byLocale = Object.fromEntries(
    LOCALES.map((locale) => [locale, translatorFor(locale)]),
  ) as Record<Locale, Translate>;

  text(message: string, locale: Locale): string {
    return readMessage(message, this.byLocale[locale]);
  }
}

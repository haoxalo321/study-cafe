import { DEFAULT_LOCALE, isLocale, type Locale, LOCALES } from '@cafe/shared';

export const ENABLED_LOCALES: readonly Locale[] = LOCALES;

/** Giá trị lạ → tiếng Việt. */
export const enabledLocale = (value: unknown): Locale => (isLocale(value) ? value : DEFAULT_LOCALE);

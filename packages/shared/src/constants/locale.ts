/**
 * Ngôn ngữ của hệ thống, mã theo BCP 47 (ADR-010). Thêm ngôn ngữ = thêm một dòng ở đây và một bộ tệp dịch.
 */
export const LOCALE = { VI: 'vi', EN: 'en' } as const;
export type Locale = (typeof LOCALE)[keyof typeof LOCALE];
export const LOCALES = Object.values(LOCALE) as [Locale, ...Locale[]];

/** Người chưa chọn gì, và ngôn ngữ thay thế khi thiếu câu. */
export const DEFAULT_LOCALE: Locale = LOCALE.VI;

/** Tên viết bằng chính ngôn ngữ đó, không dịch. */
// check-allow i18n-text: tên ngôn ngữ viết bằng chính nó
export const LOCALE_NAME: Record<Locale, string> = { vi: 'Tiếng Việt', en: 'English' };

/** Quy ước viết ngày, số. Tiếng Anh dùng kiểu Anh để ngày luôn đứng trước tháng. */
export const LOCALE_FORMAT: Record<Locale, string> = { vi: 'vi-VN', en: 'en-GB' };

/** Lựa chọn trên trình duyệt. Web đọc để dựng trang và tự ghi khi chưa đăng nhập, nên không phải httpOnly. */
export const LOCALE_COOKIE = 'locale';
/** Có cookie này: ngôn ngữ đang hiện là của tài khoản vừa dùng, không phải lựa chọn trên trình duyệt. */
export const LOCALE_FROM_ACCOUNT_COOKIE = 'locale_from_account';
export const LOCALE_COOKIE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

export const isLocale = (value: unknown): value is Locale => LOCALES.some((locale) => locale === value);

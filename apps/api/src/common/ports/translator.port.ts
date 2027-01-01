import type { Locale } from '@cafe/shared';

export const TRANSLATOR = Symbol('TRANSLATOR');

/** Dịch câu mang mã (`msg`, `validationText`) sang ngôn ngữ của người đọc. Chữ thường giữ nguyên. */
export interface TranslatorPort {
  /** `locale` luôn phải truyền: việc nền không có request nên không được ngầm hiểu. */
  text(message: string, locale: Locale): string;
}

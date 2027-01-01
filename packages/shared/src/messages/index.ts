import { DEFAULT_LOCALE, type Locale } from '../constants/locale.js';
import labelEn from './en/label.json' with { type: 'json' };
import validationEn from './en/validation.json' with { type: 'json' };
import labelVi from './vi/label.json' with { type: 'json' };
import validationVi from './vi/validation.json' with { type: 'json' };

interface SharedMessages {
  label: typeof labelVi;
  validation: typeof validationVi;
}

/**
 * Câu mà API cũng phải dịch được: nhãn enum, câu kiểm tra dữ liệu. Web không dùng hằng số này, web đọc từng tệp để
 * trình duyệt không phải tải phần không dùng.
 */
export const SHARED_MESSAGES: Record<Locale, SharedMessages> = {
  vi: { label: labelVi, validation: validationVi },
  en: { label: labelEn, validation: validationEn },
};

type Labels = typeof labelVi;
/** Nhãn của một giá trị enum, cho nơi biết sẵn ngôn ngữ người đọc (email). */
export const labelOf = <G extends keyof Labels>(
  group: G,
  value: keyof Labels[G] & string,
  locale: Locale = DEFAULT_LOCALE,
): string => (SHARED_MESSAGES[locale].label[group] as Record<string, string>)[value] ?? value;

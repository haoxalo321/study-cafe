import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { EMPTY_VALUE } from '@/lib/format';

/** Có số để hiện chưa? (`undefined` = đang tải, `null` = không lấy được.) */
export function hasCount(value: ReactNode): boolean {
  return value !== undefined && value !== null;
}

/**
 * Một con số lấy từ API: đang tải → khung xám nhỏ đúng chiều cao chữ (không hiện "…" hay số 0 giả), lỗi → "—".
 * Kích thước theo cỡ chữ (rộng giữa số 1 và 2 chữ số) nên dùng được ở mọi nơi và số hiện ra gần như không đẩy chữ bên cạnh. Dùng `span` vì hay nằm trong nút / link.
 */
export function CountValue({ value }: { value: ReactNode }) {
  const t = useTranslations('common');
  if (value === undefined)
    return (
      <span className="inline-flex h-[1lh] items-center">
        <span
          className="bg-foreground/10 inline-block h-[0.8em] w-[1.5ch] animate-pulse rounded"
          aria-hidden
        />
        <span className="sr-only">{t('loading')}</span>
      </span>
    );
  if (value === null)
    return (
      <>
        <span aria-hidden>{EMPTY_VALUE}</span>
        <span className="sr-only">{t('unavailable')}</span>
      </>
    );
  return value;
}

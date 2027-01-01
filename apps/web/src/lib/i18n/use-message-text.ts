'use client';

import { readMessage } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { errorMessage } from '@/lib/api/api-error';

/**
 * Câu mang mã (`validationText`, `messageRef`) → câu theo ngôn ngữ đang xem. Câu API đã dịch thì giữ nguyên.
 */
export function useMessageText(): (text: string) => string {
  const t = useTranslations();
  return useCallback(
    (text) =>
      readMessage(text, (key, values) => {
        const known = key as Parameters<typeof t>[0];
        // check-allow i18n-unused: mã câu nằm trong chuỗi, nơi tạo chuỗi đã được kiểm
        return t.has(known) ? t(known, values as never) : null;
      }),
    [t],
  );
}

/** Câu báo cho một lỗi bất kỳ: lỗi API đọc câu của API, còn lại là lỗi kết nối. */
export function useErrorText(): (error: unknown) => string {
  const read = useMessageText();
  return useCallback((error) => read(errorMessage(error)), [read]);
}

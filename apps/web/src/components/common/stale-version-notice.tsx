'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { Notice } from '@/components/common/notice';
import { Button } from '@/components/ui/button';
import { STALE_FORM_ERROR } from '@/lib/api/use-form-error';

/** Người khác vừa sửa bản ghi đang mở: giữ nguyên phần đang nhập tới khi bấm "Tải bản mới". */
export function StaleVersionNotice({
  message,
  onReloaded,
}: {
  message: string | undefined;
  onReloaded: () => void;
}) {
  const t = useTranslations('common');
  const client = useQueryClient();
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  // Biểu mẫu dài: dải báo chèn thêm có thể nằm ngoài phần đang nhìn thấy.
  useEffect(() => {
    if (message) ref.current?.scrollIntoView({ block: 'nearest' });
  }, [message]);
  if (!message) return null;

  async function reload() {
    setLoading(true);
    await client.invalidateQueries();
    setLoading(false);
    onReloaded();
  }

  return (
    <div ref={ref}>
      <Notice alert className="mt-4">
        <p>{message}</p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="mt-2"
          disabled={loading}
          onClick={() => void reload()}
        >
          {t(loading ? 'loading' : 'reload')}
        </Button>
      </Notice>
    </div>
  );
}

/**
 * Bản dùng cho react-hook-form; lỗi do `applyApiError` đặt. Form phải khai `values` từ dữ liệu query: tải xong thì
 * `values` đổi và form tự nạp bản mới.
 */
export function StaleFormNotice<TValues extends FieldValues, TContext, TOutput>({
  form,
  onReloaded,
}: {
  form: UseFormReturn<TValues, TContext, TOutput>;
  /** Form giữ bản ghi lúc mở trang: nhận bản mới ở đây. */
  onReloaded?: () => void;
}) {
  return (
    <StaleVersionNotice
      message={form.formState.errors.root?.[STALE_FORM_ERROR]?.message}
      onReloaded={() => {
        onReloaded?.();
        form.clearErrors('root');
      }}
    />
  );
}

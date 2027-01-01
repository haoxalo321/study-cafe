'use client';

import { ErrorCode } from '@cafe/shared';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { toastError } from '@/lib/i18n/message-text';
import { ApiRequestError } from './api-error';

/** Lỗi chung của form khi người khác vừa sửa bản ghi — hiện bằng `StaleFormNotice`. */
export const STALE_FORM_ERROR = 'stale';

export const isStaleVersion = (error: unknown): error is ApiRequestError =>
  error instanceof ApiRequestError && error.code === ErrorCode.STALE_VERSION;

/**
 * Lỗi từ API → lỗi theo field trên form (field có trong `fields`) + toast cho phần còn lại.
 * Dùng trong xử lý submit/mutation có form.
 */
export function applyApiError<T extends FieldValues>(
  error: unknown,
  setError?: UseFormSetError<T>,
  fields: readonly (keyof T & string)[] = [],
): void {
  if (!(error instanceof ApiRequestError)) {
    toastError(error);
    return;
  }
  if (setError && isStaleVersion(error)) {
    setError(`root.${STALE_FORM_ERROR}`, { message: error.message });
    return;
  }
  let mapped = false;
  for (const detail of error.details) {
    if (setError && (fields as readonly string[]).includes(detail.field)) {
      setError(detail.field as Path<T>, { message: detail.message });
      mapped = true;
    }
  }
  if (!mapped) toastError(error);
}

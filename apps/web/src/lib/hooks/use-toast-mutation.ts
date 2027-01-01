'use client';

import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';
import { applyApiError } from '@/lib/api/use-form-error';

/** Cùng tham số: cùng giá trị, hoặc object có mọi field giống nhau (vd `{ file, facultyId }` dựng lại mỗi lần bấm). */
function sameVars(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (a instanceof Blob || b instanceof Blob) return false;
  const left = Object.entries(a);
  const right = new Map(Object.entries(b));
  return left.length === right.size && left.every(([key, value]) => Object.is(value, right.get(key)));
}

/**
 * Bấm đúp: nút chỉ tắt ở lần vẽ sau nên lần bấm thứ 2 vẫn lọt → gửi 2 lần (vd nhập Excel nhân đôi). Lời gọi cùng tham
 * số trong lúc lời gọi trước chưa xong được gộp vào lời gọi đó.
 *
 * Mutation dùng chung: thành công → toast + làm mới các query liên quan; lỗi → toast thông báo API.
 * Form cần map lỗi theo field thì gọi `applyApiError` với setError trong onError riêng.
 */
export function useToastMutation<TVars, TResult = unknown>({
  mutationFn,
  successMessage,
  invalidate = [],
  onSuccess,
  handleError = true,
}: {
  mutationFn: (vars: TVars) => Promise<TResult>;
  successMessage?: string;
  invalidate?: QueryKey[];
  onSuccess?: (result: TResult, vars: TVars) => void;
  /** false → nơi gọi tự xử lý lỗi (vd map vào form). */
  handleError?: boolean;
}) {
  const client = useQueryClient();
  const running = useRef<{ vars: TVars; promise: Promise<TResult> } | null>(null);
  const mutation = useMutation({
    mutationFn,
    onSuccess: async (result, vars) => {
      if (successMessage) toast.success(successMessage);
      // Lần tải đầu của một danh sách (vd vừa gõ ô tìm) đang dở thì `invalidateQueries` không gọi lại, và dữ liệu cũ nằm
      // lại trên trang → hủy lần đó trước.
      await Promise.all(
        invalidate.map(async (queryKey) => {
          await client.cancelQueries({ queryKey });
          await client.invalidateQueries({ queryKey });
        }),
      );
      onSuccess?.(result, vars);
    },
    onError: handleError ? (error) => applyApiError(error) : undefined,
  });
  function mutateAsync(vars: TVars): Promise<TResult> {
    if (running.current && sameVars(running.current.vars, vars)) return running.current.promise;
    const entry = { vars, promise: mutation.mutateAsync(vars) };
    running.current = entry;
    const clear = () => {
      if (running.current === entry) running.current = null;
    };
    entry.promise.then(clear, clear);
    return entry.promise;
  }

  return {
    ...mutation,
    // Giữ kiểu gốc của react-query (gọi không tham số khi `TVars` là void).
    mutateAsync: mutateAsync as typeof mutation.mutateAsync,
    /** Lỗi đã báo ở `onError` → không để thành promise bị bỏ quên. */
    mutate: ((vars: TVars) => void mutateAsync(vars).catch(() => undefined)) as typeof mutation.mutate,
  };
}

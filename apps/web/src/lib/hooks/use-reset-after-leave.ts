import { useLayoutEffect } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';

/**
 * Cho form gửi xong là sang trang khác. Next giữ trang vừa rời ở dạng ẩn (`cacheComponents`): không trả về ban đầu thì
 * lúc quay lại, nút vẫn ở trạng thái đang gửi và ô nhập còn mật khẩu của lần trước. Chưa gửi thì giữ chữ đang nhập dở;
 * `always`: rời trang là bỏ, cho form đã hỏi "Rời trang?".
 */
export function useResetAfterLeave<T extends FieldValues>(form: UseFormReturn<T>, { always = false } = {}) {
  const { reset, formState } = form;
  const leaving = always || formState.isSubmitSuccessful;
  useLayoutEffect(() => {
    // Phụ thuộc `reset`, không phụ thuộc `form`: `form` là đối tượng mới mỗi khi trạng thái form đổi.
    if (leaving) return () => reset();
  }, [leaving, reset]);
}

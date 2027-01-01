'use client';

import { toast } from 'sonner';
import { errorMessage } from '@/lib/api/api-error';
import { useMessageText } from './use-message-text';

/** Hiện một câu có thể đang mang mã câu (`@@…`). */
export function MessageText({ text }: { text: string }) {
  return useMessageText()(text);
}

/** Báo một câu có thể mang mã câu, vd `messageRef('common.copyFailed')`. */
export function toastErrorText(text: string): void {
  toast.error(<MessageText text={text} />);
}

/** Báo lỗi góc màn hình. Gọi được ở nơi không phải component: câu được dịch lúc hiện. */
export function toastError(error: unknown): void {
  toastErrorText(errorMessage(error));
}

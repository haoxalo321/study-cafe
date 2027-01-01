import { messageRef } from '@cafe/shared';
import { toast } from 'sonner';
import { toastErrorText } from './i18n/message-text';

/** Sao chép vào bộ nhớ tạm, báo kết quả bằng toast. */
export async function copyText(text: string, done: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
  } catch {
    toastErrorText(messageRef('common.copyFailed'));
  }
}

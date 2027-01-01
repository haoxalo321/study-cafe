import { AlertCircle } from 'lucide-react';
import { MessageText } from '@/lib/i18n/message-text';

/** Lỗi chung của form đăng nhập / đăng ký (lỗi theo ô hiện dưới ô). */
export function FormAlert({ message }: { message: string | undefined }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="border-destructive/30 bg-destructive/5 text-destructive flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <MessageText text={message} />
    </div>
  );
}

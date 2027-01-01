'use client';

import type { ReactNode } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { askDiscard } from '@/lib/ask-discard';
import { useBeforeUnload } from '@/lib/hooks/use-before-unload';

/**
 * `Dialog` chứa form: khi còn thay đổi chưa lưu (`dirty`) mà người dùng đóng hộp (Esc, nhấn ra ngoài, nút X, nút Hủy)
 * → hỏi "Bỏ thay đổi?" thay vì mất dữ liệu đang nhập; đóng tab / tải lại cũng được trình duyệt hỏi lại.
 * Đóng sau khi lưu thành công (gọi thẳng `setOpen(false)`) không bị hỏi.
 */
export function GuardedDialog({
  open,
  onOpenChange,
  dirty,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dirty: boolean;
  children: ReactNode;
}) {
  useBeforeUnload(open && dirty);

  async function change(next: boolean) {
    if (next || !dirty || (await askDiscard())) onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => void change(next)}>
      {children}
    </Dialog>
  );
}

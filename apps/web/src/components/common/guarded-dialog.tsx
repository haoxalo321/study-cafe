'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { useBeforeUnload } from '@/lib/hooks/use-before-unload';

/**
 * `Dialog` chứa form: khi còn thay đổi chưa lưu (`dirty`) mà người dùng đóng hộp (Esc, bấm ra ngoài, nút X, nút Hủy)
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
  const t = useTranslations('common.unsaved');
  const [confirming, setConfirming] = useState(false);
  useBeforeUnload(open && dirty);

  function change(next: boolean) {
    if (!next && dirty) setConfirming(true);
    else onOpenChange(next);
  }

  function discard() {
    setConfirming(false);
    onOpenChange(false);
  }

  return (
    <>
      <Dialog open={open} onOpenChange={change}>
        {children}
      </Dialog>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('description')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('keep')}</AlertDialogCancel>
            <Button variant="destructive" onClick={discard}>
              {t('discard')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

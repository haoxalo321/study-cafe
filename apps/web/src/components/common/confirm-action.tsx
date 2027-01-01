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
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useControllableOpen } from '@/lib/hooks/use-controllable-open';

/**
 * Nút có hộp xác nhận cho thao tác khó hoàn tác (xóa, khóa tài khoản...).
 * Mở từ menu (không có nút riêng): bỏ `trigger`, truyền `open` + `onOpenChange`.
 */
export function ConfirmAction({
  trigger,
  open: controlledOpen,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive,
  confirmDisabled,
  onConfirm,
  children,
}: {
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  /** Chưa làm được (lý do nằm trong nội dung hộp). */
  confirmDisabled?: boolean;
  /** Đóng hộp thoại khi promise xong; lỗi do nơi gọi xử lý (toast). */
  onConfirm: () => Promise<unknown>;
  /**
   * Nội dung thêm (vd ô ghi chú) — đặt NGOÀI phần đầu: phần đầu là lưới căn theo nội dung, ô nhập đặt trong mô tả sẽ
   * co giãn theo chữ đang gõ.
   */
  children?: ReactNode;
}) {
  const t = useTranslations('common');
  const [open, setOpen] = useControllableOpen(controlledOpen, onOpenChange);
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch {
      // Nơi gọi đã báo lỗi; giữ hộp thoại để người dùng thử lại hoặc hủy.
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
      <AlertDialogContent focusFirstField>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t('cancel')}</AlertDialogCancel>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            disabled={pending || confirmDisabled}
            onClick={confirm}
          >
            {pending ? t('processing') : (confirmLabel ?? t('confirm'))}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

'use client';

import { useTranslations } from 'next-intl';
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
import { answerDiscard, useDiscardQuestion } from '@/lib/ask-discard';

/** Hộp "Bỏ thay đổi chưa lưu?" dùng chung, đặt một lần ở khung ứng dụng. Mở bằng `askDiscard()`. */
export function DiscardDialog() {
  const { isOpen, description } = useDiscardQuestion();
  const t = useTranslations('common.unsaved');
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && answerDiscard(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title')}</AlertDialogTitle>
          <AlertDialogDescription>{description ?? t('description')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('keep')}</AlertDialogCancel>
          <Button variant="destructive" onClick={() => answerDiscard(true)}>
            {t('discard')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

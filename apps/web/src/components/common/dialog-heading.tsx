import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { HelpTip } from '@/components/common/help-tip';
import { DialogHeader, DialogTitle } from '@/components/ui/dialog';

/** Đầu hộp thoại có phần giải thích thêm: đặt sau icon "?" cạnh tiêu đề. Điều phải biết ngay thì dùng `DialogDescription`. */
export function DialogHeading({ title, help }: { title: string; help?: ReactNode }) {
  const t = useTranslations('common');
  return (
    <DialogHeader>
      <div className="flex items-center gap-2">
        <DialogTitle>{title}</DialogTitle>
        {help && <HelpTip label={t('explain', { subject: title })}>{help}</HelpTip>}
      </div>
    </DialogHeader>
  );
}

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { HelpTip } from '@/components/common/help-tip';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

/** Đầu hộp thoại có phần giải thích thêm: đặt sau icon "?" cạnh tiêu đề. Điều phải biết ngay thì đặt ở `description`. */
export function DialogHeading({
  title,
  help,
  description,
}: {
  title: string;
  help?: ReactNode;
  description?: string;
}) {
  const t = useTranslations('common');
  return (
    <DialogHeader>
      <div className="flex items-center gap-2">
        <DialogTitle>{title}</DialogTitle>
        {help && <HelpTip label={t('explain', { subject: title })}>{help}</HelpTip>}
      </div>
      {description && <DialogDescription>{description}</DialogDescription>}
    </DialogHeader>
  );
}

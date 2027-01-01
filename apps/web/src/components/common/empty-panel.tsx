import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { IconTile } from '@/components/common/icon-tile';
import { Tone } from '@/components/common/status-badge';

/** Khung trạng thái rỗng cỡ lớn (ngoài bảng): icon + tiêu đề + mô tả + nút. */
export function EmptyPanel({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="bg-card dot-grid-light flex flex-col items-center rounded-xl border px-8 py-14 text-center shadow-xs">
      <IconTile tone={Tone.INFO} className="bg-primary/10 text-primary size-14 rounded-full">
        <Icon className="size-7" aria-hidden />
      </IconTile>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      {description && <p className="text-muted-foreground mt-1 max-w-md text-sm">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

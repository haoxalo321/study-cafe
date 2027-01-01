import type { ReactNode } from 'react';
import { Tone } from '@/components/common/status-badge';
import { cn } from '@/lib/utils';

const TONE_CLASS: Record<Tone, string> = {
  [Tone.NEUTRAL]: 'bg-muted text-muted-foreground',
  [Tone.WARNING]: 'bg-warning-soft text-warning',
  [Tone.INFO]: 'bg-info-soft text-info',
  [Tone.SUCCESS]: 'bg-success-soft text-success',
  [Tone.DANGER]: 'bg-destructive-soft text-destructive',
};

/**
 * Ô chứa icon (thẻ số liệu, việc cần làm, trạng thái rỗng, logo...). Kích thước và bo góc truyền qua `className`
 * (vd `size-9 rounded-lg`); `className` thắng màu của `tone`.
 */
export function IconTile({
  tone,
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      data-slot="icon-tile"
      className={cn('grid shrink-0 place-items-center', tone && TONE_CLASS[tone], className)}
    >
      {children}
    </span>
  );
}

import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

/** Sắc thái của trạng thái — mỗi feature map enum của mình sang Tone, không tự chọn màu. */
export const Tone = {
  /** Đóng, hủy, nháp */
  NEUTRAL: 'neutral',
  /** Đang chờ xử lý */
  WARNING: 'warning',
  /** Đã qua 1 bước, đang tiến triển */
  INFO: 'info',
  /** Hoạt động, đang diễn ra, hoàn thành */
  SUCCESS: 'success',
  /** Bị từ chối, hết hạn, bị khóa */
  DANGER: 'danger',
} as const;
export type Tone = (typeof Tone)[keyof typeof Tone];

/** Màu chấm theo sắc thái (badge, timeline). */
export const TONE_DOT: Record<Tone, string> = {
  [Tone.NEUTRAL]: 'bg-muted-foreground/60',
  [Tone.WARNING]: 'bg-warning',
  [Tone.INFO]: 'bg-info',
  [Tone.SUCCESS]: 'bg-success',
  [Tone.DANGER]: 'bg-destructive',
};

/** Chấm màu theo sắc thái. Kích thước truyền qua `className`. */
export function ToneDot({ tone, className }: { tone: Tone; className?: string }) {
  return (
    <span
      aria-hidden
      data-slot="tone-dot"
      className={cn('shrink-0 rounded-full', TONE_DOT[tone], className)}
    />
  );
}

/** Badge trạng thái có chấm màu — dùng cho mọi trạng thái nghiệp vụ để màu sắc nhất quán toàn app. */
export function StatusBadge({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Badge variant={tone} className={cn('h-6 gap-1.5 px-2.5', className)}>
      <ToneDot tone={tone} className="size-1.5" />
      {children}
    </Badge>
  );
}

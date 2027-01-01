import { ChevronRight, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { IconTile } from '@/components/common/icon-tile';
import { StatusBadge, Tone } from '@/components/common/status-badge';
import { Skeleton } from '@/components/ui/skeleton';

/** Một loại việc đang chờ: icon, tên, số lượng; cả dòng là liên kết tới danh sách đã lọc. Đặt trong `<ul className="divide-y">`. */
export function TodoRow({
  icon: Icon,
  label,
  sub,
  count,
  tone = Tone.WARNING,
  href,
}: {
  icon: LucideIcon;
  label: string;
  sub?: ReactNode;
  count: number;
  tone?: Tone;
  href: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="notice-row hover:bg-muted/50 flex min-h-14 items-center gap-3 px-5 py-3 transition-colors"
      >
        <IconTile tone={tone} className="bg-muted text-muted-foreground size-9 rounded-lg">
          <Icon className="size-4" aria-hidden />
        </IconTile>
        <span className="min-w-0 flex-1">
          <span className="notice-row-title block text-sm font-medium transition-colors">{label}</span>
          {sub && <span className="text-muted-foreground block text-xs">{sub}</span>}
        </span>
        <StatusBadge tone={tone}>
          <span className="tabular-nums">{count}</span>
        </StatusBadge>
        <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
      </Link>
    </li>
  );
}

const SKELETON_ROWS = 3;

export function TodoRowsSkeleton() {
  return (
    <ul className="divide-y" aria-busy="true">
      {Array.from({ length: SKELETON_ROWS }, (_, i) => (
        <li key={i} className="flex items-center gap-3 px-5 py-3">
          <Skeleton className="size-9 rounded-lg" />
          <Skeleton className="h-4 w-1/2" />
        </li>
      ))}
    </ul>
  );
}

import { ArrowRight, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CountValue, hasCount } from '@/components/common/count-value';
import { IconTile } from '@/components/common/icon-tile';
import { Tone } from '@/components/common/status-badge';
import { cn } from '@/lib/utils';

/**
 * Thẻ số liệu (trang tổng quan). Có `href` → cả thẻ là link tới danh sách đã lọc; số 0 → không thành link (danh sách
 * chắc chắn trống). `value` = `undefined` khi đang tải (khung xám), `null` khi không lấy được.
 */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = Tone.NEUTRAL,
  href: listHref,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: Tone;
  href?: string;
}) {
  const href = value === 0 || !hasCount(value) ? undefined : listHref;
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="text-muted-foreground text-sm font-medium">{label}</div>
        <IconTile tone={tone} className="size-9 rounded-lg">
          <Icon className="size-[18px]" aria-hidden />
        </IconTile>
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div className="font-display text-3xl font-semibold tracking-tight tabular-nums">
          <CountValue value={value} />
        </div>
        {/* Có link → mũi tên xanh: nhìn là biết thẻ bấm được (mở danh sách đã lọc). */}
        {href && (
          <span className="bg-primary/10 text-primary grid size-7 shrink-0 place-items-center rounded-full transition-transform group-hover:translate-x-0.5">
            <ArrowRight className="size-4" aria-hidden />
          </span>
        )}
      </div>
      {hint && <div className="text-muted-foreground mt-1 text-xs">{hint}</div>}
    </>
  );
  const className = 'bg-card block rounded-xl border p-4 shadow-xs sm:p-5';
  return href ? (
    <Link
      href={href}
      className={cn(className, 'group hover-lift hover:border-primary/40 transition-colors hover:shadow-sm')}
    >
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

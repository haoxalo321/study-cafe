import Link from 'next/link';
import { Tone, TONE_DOT } from '@/components/common/status-badge';
import { useFormat } from '@/lib/i18n/use-format';
import { cn } from '@/lib/utils';
import { ChevronRight } from 'lucide-react';

export interface BarItem {
  key: string;
  label: string;
  value: number;
  tone?: Tone;
  /** Có → cả dòng là link (vd danh sách đã lọc). */
  href?: string;
  /** Thay tỷ lệ trên tổng bên phải (vd tỷ lệ chuyển của phễu); chuỗi rỗng = không hiện tỷ lệ. */
  share?: string;
  /** Dòng chú thích nhỏ dưới nhãn, được xuống dòng (vd "so với bước trước"). */
  hint?: string;
}

/**
 * Thanh ngang tỷ lệ (thay biểu đồ, không thêm thư viện chart): nhãn + số + % trên tổng,
 * độ dài thanh theo tỷ lệ với giá trị lớn nhất. Luôn có chữ + số, không chỉ màu (WCAG 1.4.1).
 */
export function BarList({
  items,
  total,
  max = Math.max(1, ...items.map((i) => i.value)),
}: {
  items: readonly BarItem[];
  total: number;
  /** Giá trị ứng với thanh dài nhất; truyền khi `items` chỉ là một trang. */
  max?: number;
}) {
  const { formatPercent } = useFormat();
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const body = (
          <>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-1">
                <span className="min-w-0 wrap-break-word">{item.label}</span>
                {item.href && (
                  <ChevronRight
                    className="text-primary size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                )}
              </span>
              <span className="shrink-0 tabular-nums">
                <strong className="font-semibold">{item.value}</strong>
                {item.share !== '' && (
                  <span className="text-muted-foreground ml-1.5 text-xs">
                    {item.share ?? formatPercent(total > 0 ? item.value / total : null)}
                  </span>
                )}
              </span>
            </div>
            {item.hint && <p className="text-muted-foreground text-xs">{item.hint}</p>}
            <div className="bg-muted mt-1.5 h-2 overflow-hidden rounded-full" aria-hidden>
              <div
                data-slot="tone-dot"
                data-tone={item.tone ?? Tone.INFO}
                className={cn('h-full rounded-full', TONE_DOT[item.tone ?? Tone.INFO])}
                style={{ width: `${(item.value / max) * 100}%` }}
              />
            </div>
          </>
        );
        return (
          <li key={item.key}>
            {item.href ? (
              <Link
                href={item.href}
                className="group hover:bg-muted/60 block rounded-lg px-2 py-1.5 transition-colors"
              >
                {body}
              </Link>
            ) : (
              <div className="px-2 py-1.5">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

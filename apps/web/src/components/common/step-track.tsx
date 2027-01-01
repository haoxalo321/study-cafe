import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface StepTrackItem {
  label: string;
  /** Dòng phụ nhỏ dưới tên bước (ngày, ghi chú). */
  hint?: ReactNode;
}

/**
 * Thanh bước kiểu "BƯỚC n":
 * vòng tròn (xong = dấu ✓, hiện tại = viền + quầng), nhãn "BƯỚC n", tên bước; đường nối tô màu tới bước hiện tại.
 * `current` = chỉ số bước đang diễn ra (= số bước → tất cả đã xong). Số cột lưới truyền qua `className`.
 * `connectorClassName`: ẩn đường nối ở khổ mà lưới xuống dòng (vd `max-md:hidden`).
 */
export function StepTrack({
  steps,
  current,
  label,
  className,
  connectorClassName,
  unit,
}: {
  steps: readonly StepTrackItem[];
  /** Chữ trước số thứ tự. Không có = "Bước" (quy trình); mốc thời gian truyền "Mốc". */
  unit?: string;
  current: number;
  label?: string;
  className?: string;
  connectorClassName?: string;
}) {
  const t = useTranslations('common');
  const prefix = unit ?? t('step');
  return (
    <ol aria-label={label} className={cn('grid', className)}>
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={step.label}
            aria-current={active ? 'step' : undefined}
            className="relative flex flex-col items-center gap-1 px-1 text-center"
          >
            {index > 0 && (
              <span
                aria-hidden
                data-slot="step-connector"
                data-filled={done || active}
                className={cn(
                  'absolute top-4 right-1/2 h-0.5 w-full -translate-y-1/2',
                  done || active ? 'bg-primary' : 'bg-border',
                  connectorClassName,
                )}
              />
            )}
            <span
              className={cn(
                'relative z-10 mb-1 grid size-8 place-items-center rounded-full border-2 text-xs font-semibold',
                done && 'border-primary bg-primary text-primary-foreground',
                active && 'border-primary bg-background text-primary ring-primary/15 ring-4',
                !done && !active && 'border-border bg-background text-muted-foreground',
              )}
            >
              {done ? <Check className="size-4" aria-hidden /> : index + 1}
            </span>
            <span
              className={cn(
                'text-[10px] font-bold tracking-wider uppercase',
                done || active ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              {prefix} {index + 1}
            </span>
            <span
              className={cn(
                'text-xs leading-tight',
                active ? 'text-foreground font-semibold' : done ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {step.label}
            </span>
            {step.hint && (
              <span className="text-muted-foreground text-[11px] leading-tight">{step.hint}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

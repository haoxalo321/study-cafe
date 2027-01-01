import { useTranslations } from 'next-intl';
import { TONE_DOT, ToneDot } from '@/components/common/status-badge';
import { cn } from '@/lib/utils';
import type { SeatGroup } from '../seat-mark';

/** Chú thích kèm số lượng. Nhấn một loại để làm nổi các chỗ thuộc loại đó, nhấn lại để bỏ. */
export function SeatLegend({
  groups,
  value,
  onChange,
}: {
  groups: readonly SeatGroup[];
  value: string | undefined;
  onChange: (key: string | undefined) => void;
}) {
  const t = useTranslations('floor-plan');
  return (
    <div role="group" aria-label={t('legend')} className="flex flex-wrap gap-1.5 md:ml-auto">
      {groups.map(({ key, label, tone, icon: Icon, seatIds }) => {
        const on = key === value;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? undefined : key)}
            className={cn(
              'inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors max-md:min-h-10',
              on ? 'border-primary bg-accent' : 'hover:bg-muted',
            )}
          >
            {Icon ? (
              <span className={cn('text-card grid size-4.5 place-items-center rounded-full', TONE_DOT[tone])}>
                <Icon className="size-3" strokeWidth={2.75} aria-hidden />
              </span>
            ) : (
              <ToneDot tone={tone} className="size-2" />
            )}
            {label}
            <span className="text-muted-foreground tabular-nums">{seatIds.size}</span>
          </button>
        );
      })}
    </div>
  );
}

import { useTranslations } from 'next-intl';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * Ô ngày: số ngày lớn + "TH12".
 * Màu theo token `accent`. Ngày đầy đủ có ở `title` + cho trình đọc màn hình.
 */
export function DateBadge({ date, className }: { date: string; className?: string }) {
  const t = useTranslations('common.time');
  const full = formatDate(date);
  const [day, month] = full.split('/');
  return (
    <time
      dateTime={date}
      title={full}
      className={cn(
        'bg-accent text-accent-foreground grid w-12 shrink-0 place-items-center self-start rounded-lg py-1.5 leading-none',
        className,
      )}
    >
      <span aria-hidden className="text-lg font-bold tabular-nums">
        {day}
      </span>
      <span aria-hidden className="mt-0.5 text-[10px] font-semibold tracking-wide uppercase">
        {t('monthShort', { month: Number(month) })}
      </span>
      <span className="sr-only">{full}</span>
    </time>
  );
}

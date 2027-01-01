import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import type { ListFilter } from './list-filters';

const INPUT_CLASS = 'w-36 max-md:h-10 max-sm:flex-1 max-sm:px-2';

/** Hai ô ngày "từ – đến" trên thanh lọc. Lịch chặn chọn ngược; gõ tay vẫn ngược được nên phải nói ra. */
function DateRangeInputs({
  from,
  to,
  onFrom,
  onTo,
}: {
  from: string | undefined;
  to: string | undefined;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
}) {
  const t = useTranslations('common');
  const reversed = Boolean(from && to && from > to);
  return (
    <div className="flex flex-wrap items-center gap-1.5 max-sm:w-full">
      <Input
        type="date"
        aria-label={t('dateRange.from')}
        className={INPUT_CLASS}
        value={from ?? ''}
        max={to}
        aria-invalid={reversed}
        onChange={(e) => onFrom(e.target.value)}
      />
      <span className="text-muted-foreground text-sm">{t('dateRange.until')}</span>
      <Input
        type="date"
        aria-label={t('dateRange.to')}
        className={INPUT_CLASS}
        value={to ?? ''}
        min={from}
        aria-invalid={reversed}
        onChange={(e) => onTo(e.target.value)}
      />
      {reversed && (
        <p role="alert" className="text-destructive text-xs">
          {t('dateRangeReversed')}
        </p>
      )}
    </div>
  );
}

/** Hai ô ngày trong `ListToolbar`, lưu ở bộ lọc `from`, `to` của danh sách. */
export function dateRangeFilter(
  { from, to }: { from?: string; to?: string },
  setFilter: (key: 'from' | 'to', value: string | undefined) => void,
): ListFilter {
  return {
    key: 'dates',
    active: Boolean(from || to),
    node: (
      <DateRangeInputs
        from={from}
        to={to}
        onFrom={(value) => setFilter('from', value)}
        onTo={(value) => setFilter('to', value)}
      />
    ),
  };
}

'use client';

import { addDays } from '@cafe/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFormat } from '@/lib/i18n/use-format';

/** Chuyển ngày đang xem: lùi, tiến một ngày, chọn ngày bất kỳ, về hôm nay. */
export function DaySwitcher({
  date,
  today,
  onChange,
}: {
  date: string;
  today: string;
  onChange: (date: string) => void;
}) {
  const t = useTranslations('bookings.day');
  const { formatWeekdayDate } = useFormat();
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 max-md:[&_[data-size]]:h-10">
      <div className="flex items-center gap-1">
        <Button
          size="icon"
          variant="outline"
          className="max-md:size-10"
          aria-label={t('previous')}
          onClick={() => onChange(addDays(date, -1))}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <Input
          type="date"
          aria-label={t('pick')}
          className="w-38 max-md:h-10"
          value={date}
          // Đang gõ dở thì ô ngày trống.
          onChange={(event) => event.target.value && onChange(event.target.value)}
        />
        <Button
          size="icon"
          variant="outline"
          className="max-md:size-10"
          aria-label={t('next')}
          onClick={() => onChange(addDays(date, 1))}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>
      <h2 aria-live="polite" className="px-1 font-semibold">
        {date === today ? t('todayIs', { date: formatWeekdayDate(date) }) : formatWeekdayDate(date)}
      </h2>
      {date !== today && (
        <Button variant="outline" onClick={() => onChange(today)}>
          {t('today')}
        </Button>
      )}
    </div>
  );
}

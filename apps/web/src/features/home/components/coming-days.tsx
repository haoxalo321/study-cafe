import { addDays } from '@cafe/shared';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { SectionCard } from '@/components/common/detail';
import { LoadError } from '@/components/common/load-error';
import { Skeleton } from '@/components/ui/skeleton';
import { bookingsUrl, QUERY_PARAM } from '@/config/routes';
import { bookingKeys, bookingsApi } from '@/features/bookings';
import { useFormat } from '@/lib/i18n/use-format';
import { cn } from '@/lib/utils';

const DAYS = 7;

/** Số lượt giữ của 7 ngày tới, không gồm hôm nay (spec 10 BR-8). Nhấn vào ngày thì mở trang Giữ chỗ của ngày đó. */
export function ComingDays({ today }: { today: string }) {
  const t = useTranslations('home.days');
  const tBookings = useTranslations('bookings');
  const { formatWeekdayDate } = useFormat();
  const query = { from: today && addDays(today, 1), days: DAYS };
  const { data, error, refetch } = useQuery({
    queryKey: bookingKeys.dailyTotals(query),
    queryFn: () => bookingsApi.dailyTotals(query),
    enabled: today !== '',
  });

  return (
    <SectionCard title={t('title')} flush={!error || !!data}>
      {data ? (
        <ul className="divide-y">
          {data.map(({ date, bookings, guests }) => (
            <li key={date}>
              <Link
                href={bookingsUrl({ [QUERY_PARAM.DATE]: date })}
                className="hover:bg-muted/50 focus-visible:ring-ring/50 flex min-h-10 flex-wrap items-center gap-x-3 px-5 py-2 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-inset max-md:min-h-11"
              >
                <span className="flex-1 font-medium whitespace-nowrap">{formatWeekdayDate(date)}</span>
                <span className={cn('tabular-nums', bookings === 0 && 'text-muted-foreground')}>
                  {bookings > 0 ? tBookings('summary', { bookings, guests }) : t('none')}
                </span>
                <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : error ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <div className="px-5 py-4">
          <Skeleton className="h-64" />
        </div>
      )}
    </SectionCard>
  );
}

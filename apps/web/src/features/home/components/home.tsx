'use client';

import { Permission } from '@cafe/shared';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { PageHeader } from '@/components/common/page-header';
import { PageTitle } from '@/components/common/page-title';
import { Button } from '@/components/ui/button';
import { bookingsUrl, NEW_RECORD, SUB_PAGE } from '@/config/routes';
import { NoFloorPlan } from '@/features/bookings';
import { useFloorPlan } from '@/features/floor-plan';
import { useCurrentUser, usePermission } from '@/lib/auth/current-user-context';
import { useToday } from '@/lib/hooks/use-today';
import { ComingDays } from './coming-days';
import { ReviewTasks } from './review-tasks';
import { Today } from './today';

/** Trang chủ (spec 10): khách cần đón, hôm nay đông lúc nào, mấy ngày tới ra sao. */
export function Home() {
  const t = useTranslations('home');
  const tNav = useTranslations('nav');
  const tBookings = useTranslations('bookings');
  const label = useTranslations('label');
  const user = useCurrentUser();
  const canUpdate = usePermission(Permission.BOOKING_UPDATE);
  const today = useToday();
  const plan = useFloorPlan();
  const hasSeats = !!plan.data && plan.data.seats.length > 0;

  return (
    <>
      <PageTitle title={tNav('item.home')} />
      <PageHeader
        eyebrow={label(`role.${user.role}`)}
        title={<>{t('greeting', { name: user.fullName })}</>}
        actions={
          canUpdate &&
          hasSeats && (
            <Button asChild>
              <Link href={bookingsUrl({ [SUB_PAGE.EDIT]: NEW_RECORD })}>
                <Plus aria-hidden />
                {tBookings('add')}
              </Link>
            </Button>
          )
        }
      />
      <div className="space-y-6">
        {plan.data && !hasSeats ? (
          <NoFloorPlan />
        ) : (
          <Today date={today} plan={plan} aside={<ComingDays today={today} />} />
        )}
        <ReviewTasks />
      </div>
    </>
  );
}

'use client';

import { Permission } from '@cafe/shared';
import { Armchair, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyPanel } from '@/components/common/empty-panel';
import { LoadError } from '@/components/common/load-error';
import { Notice } from '@/components/common/notice';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/config/routes';
import { useFloorPlan } from '@/features/floor-plan';
import { useTicketTypes } from '@/features/price-list';
import { usePermission } from '@/lib/auth/current-user-context';
import { timeOfDay } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useBookingDay } from '../hooks/use-booking-day';
import { useEditorPage } from '../hooks/use-editor-page';
import { useShownDate } from '../hooks/use-shown-date';
import { BookingEditor } from './booking-editor';
import { DayBoard } from './day-board';
import { DaySwitcher } from './day-switcher';
import { WORKSPACE_CLASS } from './workspace';

/** Trang Giữ chỗ (spec 07): ai giữ chỗ trong ngày, mấy giờ, chỗ nào. */
export function Bookings() {
  const t = useTranslations('bookings');
  const canUpdate = usePermission(Permission.BOOKING_UPDATE);
  const { date, today, listHref, show } = useShownDate();
  const day = useBookingDay(date);
  const plan = useFloorPlan();
  const tickets = useTicketTypes();
  const [selectedId, setSelectedId] = useState<string>();
  const hasSeats = !!plan.data && plan.data.seats.length > 0;
  const failed = plan.data ? day : plan;
  const editor = useEditorPage({ items: day.data?.items, now: day.now, enabled: canUpdate && hasSeats });

  return (
    <>
      <PageHeader
        title={editor.title ?? t('title')}
        back={editor.title ? { href: listHref, label: t('title') } : undefined}
        actions={
          canUpdate &&
          hasSeats &&
          !editor.title && (
            // Đóng biểu mẫu thì con trỏ về nút này.
            <Button autoFocus={editor.hasOpened} onClick={editor.add}>
              <Plus aria-hidden />
              {t('add')}
            </Button>
          )
        }
      />
      {plan.data && !hasSeats ? (
        <EmptyPanel
          icon={Armchair}
          title={t('noPlan.title')}
          description={t('noPlan.description')}
          action={
            <Button asChild>
              <Link href={ROUTES.FLOOR_PLAN}>{t('noPlan.open')}</Link>
            </Button>
          }
        />
      ) : editor.title && plan.data && date && !tickets.isLoading ? (
        <BookingEditor
          key={editor.booking?.id}
          title={editor.title}
          booking={editor.booking}
          seatsOnly={editor.seatsOnly}
          date={date}
          plan={plan.data}
          tickets={tickets.data ?? []}
          onClose={editor.close}
          onSaved={(saved) => {
            // Địa chỉ của ngày vừa lưu không còn phần biểu mẫu nên biểu mẫu tự đóng.
            show(saved.date);
            setSelectedId(saved.id);
          }}
        />
      ) : (
        <>
          {date && <DaySwitcher date={date} today={today} onChange={show} />}
          {day.data && (day.isError || day.isPaused) && (
            <Notice className="mb-4">{t('outdated', { time: timeOfDay(day.dataUpdatedAt) })}</Notice>
          )}
          {plan.data && day.data ? (
            <DayBoard
              items={day.data.items}
              now={day.now}
              isPastDay={date < today}
              plan={plan.data}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onEdit={editor.edit}
              onMove={editor.move}
            />
          ) : failed.error ? (
            <LoadError error={failed.error} onRetry={() => void failed.refetch()} />
          ) : (
            <div className={cn('max-xl:space-y-4', WORKSPACE_CLASS)}>
              <Skeleton className="h-96 rounded-xl" />
              <Skeleton className="aspect-5/3 w-full rounded-xl max-xl:hidden" />
            </div>
          )}
        </>
      )}
    </>
  );
}

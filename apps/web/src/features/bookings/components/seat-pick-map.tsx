'use client';

import type { FloorPlanData } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { Tone } from '@/components/common/status-badge';
import { FloorPlanView, type SeatGroup, type SeatMark } from '@/features/floor-plan';
import { BOOKING_LOOK } from '../booking-look';
import { clocksOf } from '../booking-form';
import { useBookingText } from '../hooks/use-booking-text';
import type { SeatPick } from '../hooks/use-seat-pick';

const LOOK = { ...BOOKING_LOOK.BOOKED, tone: Tone.NEUTRAL };

/** Sơ đồ để chọn chỗ: chỗ đã giữ trong khung giờ đang nhập thì mờ đi và ghi giờ. */
export function SeatPickMap({ plan, pick }: { plan: FloorPlanData; pick: SeatPick }) {
  const t = useTranslations('bookings.pick');
  const text = useBookingText();
  const { taken, seatIds } = pick;

  const marks = useMemo(
    () =>
      new Map<string, SeatMark>(
        [...taken].map(([seatId, booking]) => [
          seatId,
          {
            ...LOOK,
            label: `${t('takenGroup')}: ${text.periodOf(booking)}, ${text.nameOf(booking)}`,
            caption: clocksOf(booking).startTime,
          },
        ]),
      ),
    [taken, t, text],
  );
  const unavailable = useMemo(
    () =>
      new Set([
        ...taken.keys(),
        ...plan.seats.filter(({ pauseReason }) => pauseReason !== null).map(({ id }) => id),
      ]),
    [taken, plan.seats],
  );
  const groups: SeatGroup[] = [
    { key: 'taken', label: t('takenGroup'), ...LOOK, seatIds: new Set(taken.keys()) },
  ];

  return (
    <FloorPlanView
      plan={plan}
      marks={marks}
      groups={groups}
      selectedIds={new Set(seatIds)}
      unavailableIds={unavailable}
      restLabel={t('free')}
      onSelect={pick.toggle}
    />
  );
}

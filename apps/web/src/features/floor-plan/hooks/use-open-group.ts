import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { Tone } from '@/components/common/status-badge';
import type { DrawnSeat, SeatGroup } from '../seat-mark';

/** Các chỗ không tạm ngưng. */
export function useOpenGroup(seats: readonly DrawnSeat[]): SeatGroup {
  const t = useTranslations('floor-plan');
  return useMemo(
    () => ({
      key: 'open',
      label: t('status.open'),
      tone: Tone.SUCCESS,
      seatIds: new Set(seats.flatMap(({ id, pauseReason }) => (pauseReason === null ? id : []))),
    }),
    [seats, t],
  );
}

import { Ban } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { Tone } from '@/components/common/status-badge';
import type { DrawnSeat, SeatGroup, SeatMark } from '../seat-mark';

/** Chỗ tạm ngưng trông giống nhau ở mọi trang có sơ đồ. */
export function usePausedMarks(seats: readonly DrawnSeat[]): {
  marks: ReadonlyMap<string, SeatMark>;
  group: SeatGroup;
} {
  const t = useTranslations('floor-plan');
  return useMemo(() => {
    const marks = new Map<string, SeatMark>();
    for (const { id, pauseReason } of seats)
      if (pauseReason !== null)
        marks.set(id, {
          tone: Tone.NEUTRAL,
          icon: Ban,
          label: t('seat.pausedBecause', { reason: pauseReason }),
        });
    return {
      marks,
      group: {
        key: 'paused',
        label: t('status.paused'),
        tone: Tone.NEUTRAL,
        icon: Ban,
        seatIds: new Set(marks.keys()),
      },
    };
  }, [seats, t]);
}

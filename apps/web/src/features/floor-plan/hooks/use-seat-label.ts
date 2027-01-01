import { useTranslations } from 'next-intl';
import { useCallback, useMemo } from 'react';
import { byId, type DrawnPlan, type DrawnSeat } from '../seat-mark';

/** "Chỗ 12, Ghế, Mặt tiền. Đã giữ 19:00–21:00": đủ số, loại, khu, trạng thái (spec 06 BR-7). */
export function useSeatLabel({ zones, seatTypes }: Pick<DrawnPlan, 'zones' | 'seatTypes'>) {
  const t = useTranslations('floor-plan');
  const names = useMemo(
    () => byId<{ id: string; name: string }>([...zones, ...seatTypes]),
    [zones, seatTypes],
  );
  return useCallback(
    ({ number, seatTypeId, zoneId }: DrawnSeat, status?: string) => {
      const seat = t('seat.label', {
        number,
        type: names.get(seatTypeId)?.name ?? '',
        zone: names.get(zoneId)?.name ?? '',
      });
      return status ? `${seat}. ${status}` : seat;
    },
    [names, t],
  );
}

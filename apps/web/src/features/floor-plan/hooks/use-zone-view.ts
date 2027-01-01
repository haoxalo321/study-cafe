import type { FloorPlanData } from '@cafe/shared';
import { useMemo, useState } from 'react';
import { type Box, boxAround, WHOLE_FLOOR } from '../geometry';

/** Màn hình hẹp mở sẵn theo khu: thu cả quán vào thì không đọc được số chỗ (spec 06 §5). */
const isNarrow = () => window.matchMedia('(max-width: 767px)').matches;

/**
 * Khu đang phóng to. Chỉ dùng sau khi đã có dữ liệu sơ đồ, tức là luôn chạy trong trình duyệt. `selectedIds`: chỗ được
 * chọn ở nơi khác mà không nằm trong khu đang xem thì chuyển sang khu của chỗ đó.
 */
export function useZoneView(
  { zones, seats }: Pick<FloorPlanData, 'zones' | 'seats'>,
  selectedIds?: ReadonlySet<string>,
): {
  id: string | undefined;
  view: Box;
  select: (zoneId: string | undefined) => void;
} {
  const [chosen, select] = useState(() => (isNarrow() ? zones[0]?.id : undefined));
  // Khu có thể không còn chỗ nào sau khi chỉnh sửa.
  const id = zones.some((zone) => zone.id === chosen) ? chosen : undefined;

  const selected = seats.filter((seat) => selectedIds?.has(seat.id));
  const [followed, setFollowed] = useState<string>();
  if (selected[0]?.id !== followed) {
    setFollowed(selected[0]?.id);
    if (id && selected[0] && !selected.some(({ zoneId }) => zoneId === id)) select(selected[0].zoneId);
  }

  const view = useMemo(
    () => (id ? boxAround(seats.filter(({ zoneId }) => zoneId === id)) : WHOLE_FLOOR),
    [id, seats],
  );
  return { id, view, select };
}

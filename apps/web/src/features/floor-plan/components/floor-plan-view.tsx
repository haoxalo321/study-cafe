'use client';

import type { FloorPlanData } from '@cafe/shared';
import { ZoomOut } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { usePausedMarks } from '../hooks/use-paused-marks';
import { useZoneView } from '../hooks/use-zone-view';
import type { SeatGroup, SeatMark } from '../seat-mark';
import { FloorMap } from './floor-map';
import { SeatLegend } from './seat-legend';
import { ZoneSelect } from './zone-select';

const NO_MARKS: ReadonlyMap<string, SeatMark> = new Map();

/** Sơ đồ kèm ô chọn khu và chú thích, để xem. Chỗ tạm ngưng luôn có sẵn. */
export function FloorPlanView({
  plan,
  marks = NO_MARKS,
  groups,
  selectedIds,
  unavailableIds,
  restLabel,
  onSelect,
  note,
}: {
  plan: FloorPlanData;
  marks?: ReadonlyMap<string, SeatMark>;
  /** Các loại trạng thái ở phần chú thích. */
  groups: SeatGroup[];
  selectedIds?: ReadonlySet<string>;
  /** Chỗ không chọn được lúc này: làm mờ. */
  unavailableIds?: ReadonlySet<string>;
  /** Câu cho chỗ không có trạng thái nào. */
  restLabel?: string;
  onSelect: (seatId: string) => void;
  /** Điều cần biết để đọc đúng sơ đồ. */
  note?: ReactNode;
}) {
  const t = useTranslations('floor-plan');
  const zone = useZoneView(plan, selectedIds);
  const paused = usePausedMarks(plan.seats);
  const [highlighted, setHighlighted] = useState<string>();
  const allGroups = [...groups, paused.group];
  const shown = allGroups.find(({ key }) => key === highlighted)?.seatIds;
  const allMarks = useMemo(() => new Map([...paused.marks, ...marks]), [paused.marks, marks]);

  return (
    <div className="bg-card overflow-hidden rounded-xl border shadow-xs">
      <div className="flex flex-wrap items-center gap-2 p-3">
        <ZoneSelect zones={plan.zones} value={zone.id} onChange={zone.select} />
        {zone.id && (
          <Button
            variant="outline"
            className="max-md:h-10 max-sm:hidden"
            onClick={() => zone.select(undefined)}
          >
            <ZoomOut aria-hidden />
            {t('wholeFloor')}
          </Button>
        )}
        <SeatLegend groups={allGroups} value={highlighted} onChange={setHighlighted} />
      </div>
      <FloorMap
        plan={plan}
        view={zone.view}
        marks={allMarks}
        dimmed={(id) => (shown ? !shown.has(id) : (unavailableIds?.has(id) ?? false))}
        restLabel={restLabel}
        selectedIds={selectedIds}
        highlightedIds={shown}
        onSelect={onSelect}
        onZoneSelect={zone.select}
      />
      {note && <p className="text-muted-foreground border-t px-4 py-3 text-sm">{note}</p>}
    </div>
  );
}

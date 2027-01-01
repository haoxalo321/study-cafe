'use client';

import type { BookingItem, FloorPlanData } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { PageTabsList } from '@/components/common/page-tabs';
import { Tabs, TabsContent, TabsTrigger } from '@/components/ui/tabs';
import { FloorPlanView } from '@/features/floor-plan';
import { useBookingMarks } from '../hooks/use-booking-marks';
import { BookingDetailDialog } from './booking-detail-dialog';
import { BookingList } from './booking-list';
import { BookingRow } from './booking-row';
import { MapColumn, WORKSPACE_CLASS } from './workspace';

const View = { LIST: 'list', MAP: 'map' } as const;
type View = (typeof View)[keyof typeof View];
/** Thẻ chỉ có ở màn hẹp. Màn hình rộng luôn hiển thị cả hai phần. */
const PANEL_CLASS = 'xl:data-[state=inactive]:block';

/** Danh sách và sơ đồ của một ngày: nhấn bên này thì nổi lên ở bên kia (spec 07 §6). */
export function DayBoard({
  items,
  now,
  isPastDay,
  plan,
  startsOnMap,
  selectedId,
  onSelect,
  onEdit,
  onMove,
}: {
  items: readonly BookingItem[];
  now: number;
  isPastDay: boolean;
  plan: FloorPlanData;
  /** Màn hẹp: mở sẵn thẻ sơ đồ. */
  startsOnMap: boolean;
  selectedId: string | undefined;
  onSelect: (id: string | undefined) => void;
  onEdit: (booking: BookingItem) => void;
  onMove: (booking: BookingItem) => void;
}) {
  const t = useTranslations('bookings');
  const [view, setView] = useState<View>(startsOnMap ? View.MAP : View.LIST);
  /** Chỗ vừa nhấn trên sơ đồ mà không có lượt giữ nào. */
  const [emptySeat, setEmptySeat] = useState<string>();
  const [openId, setOpenId] = useState<string>();
  const { marks, groups, bySeat } = useBookingMarks(items, now, isPastDay);
  const selected = items.find(({ id }) => id === selectedId);
  const board = useRef<HTMLDivElement>(null);
  const shownId = selected?.id;
  // Chọn từ sơ đồ: lượt tương ứng có thể nằm ngoài phần đang nhìn thấy. Lượt đổi nhóm thì trang đứng yên.
  useEffect(() => {
    if (!shownId) return;
    for (const row of board.current?.querySelectorAll(`[data-booking="${shownId}"]`) ?? [])
      row.scrollIntoView({ block: 'nearest' });
  }, [shownId]);
  const seat = selected ? undefined : plan.seats.find(({ id }) => id === emptySeat);

  function selectSeat(seatId: string) {
    const bookings = bySeat.get(seatId) ?? [];
    // Chỗ có nhiều lượt trong ngày: nhấn tiếp thì sang lượt sau.
    const next = (bookings.findIndex(({ id }) => id === selectedId) + 1) % (bookings.length || 1);
    onSelect(bookings[next]?.id);
    setEmptySeat(bookings.length === 0 ? seatId : undefined);
  }

  function open(id: string) {
    onSelect(id);
    setOpenId(id);
  }
  /** Màn hẹp: sơ đồ ở thẻ bên cạnh. */
  function showOnMap(id: string) {
    onSelect(id);
    setView(View.MAP);
  }

  return (
    <Tabs value={view} onValueChange={(next) => setView(next as View)} className="gap-4">
      <div className="xl:hidden">
        <PageTabsList>
          <TabsTrigger value={View.LIST} className="px-3">
            {t('tab.list')}
          </TabsTrigger>
          <TabsTrigger value={View.MAP} className="px-3">
            {t('tab.map')}
          </TabsTrigger>
        </PageTabsList>
      </div>
      <div ref={board} className={WORKSPACE_CLASS}>
        <TabsContent forceMount value={View.LIST} className={PANEL_CLASS}>
          <BookingList
            items={items}
            now={now}
            selectedId={selectedId}
            onOpen={open}
            onSelect={showOnMap}
            onEdit={onEdit}
            onMove={onMove}
          />
        </TabsContent>
        <MapColumn>
          <TabsContent forceMount value={View.MAP} className={PANEL_CLASS}>
            <FloorPlanView
              plan={plan}
              marks={marks}
              groups={groups}
              selectedIds={new Set(selected ? selected.seats.map(({ id }) => id) : seat && [seat.id])}
              restLabel={t('noBooking')}
              onSelect={selectSeat}
              note={
                <>
                  {seat && (
                    <span role="status" className="text-foreground block font-medium">
                      {t('seatWithout', { number: seat.number })}
                    </span>
                  )}
                  {t('note')}
                </>
              }
            />
            {selected && (
              <ul className="bg-card mt-4 overflow-clip rounded-xl border shadow-xs xl:hidden">
                <BookingRow
                  booking={selected}
                  now={now}
                  selected
                  showStatus
                  onOpen={() => open(selected.id)}
                  onSelect={() => onSelect(undefined)}
                  onEdit={() => onEdit(selected)}
                  onMove={() => onMove(selected)}
                />
              </ul>
            )}
          </TabsContent>
        </MapColumn>
      </div>
      <BookingDetailDialog
        booking={items.find(({ id }) => id === openId)}
        now={now}
        plan={plan}
        onClose={() => setOpenId(undefined)}
        onShowOnMap={showOnMap}
        onEdit={onEdit}
        onMove={onMove}
      />
    </Tabs>
  );
}

'use client';

import { type FloorPlanData, PAGE_SIZE_DEFAULT, type SeatRow } from '@cafe/shared';
import { Ban, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import {
  CARD_ACTION_ROW_CLASS,
  CARD_CELL_CORNER,
  CARD_CELL_WIDE,
  CARD_TABLE_CLASS,
  CardCellLabel,
} from '@/components/common/link-row';
import { ListCard } from '@/components/common/list-card';
import { PaginationBar } from '@/components/common/pagination-bar';
import { RowActions, RowActionsCell, RowActionsHead, RowActionsMenu } from '@/components/common/row-actions';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePagedRows } from '@/lib/hooks/use-paged-rows';
import { useResumeSeat } from '../hooks/use-resume-seat';
import { byId } from '../seat-mark';
import { PauseSeatDialog } from './pause-seat-dialog';
import { SeatStatus } from './seat-status';
import { ZoneSelect } from './zone-select';

/** Cùng dữ liệu với sơ đồ, dạng bảng theo khu (spec 06 §5). */
export function SeatTable({ plan }: { plan: FloorPlanData }) {
  const t = useTranslations('floor-plan');
  const [zoneId, setZoneId] = useState<string>();
  const [zones, seatTypes] = useMemo(() => [byId(plan.zones), byId(plan.seatTypes)], [plan]);
  const shown = zoneId ? plan.seats.filter((seat) => seat.zoneId === zoneId) : plan.seats;
  const { rows, paging } = usePagedRows(shown, { pageSize: PAGE_SIZE_DEFAULT, resetKey: zoneId });
  return (
    <ListCard
      toolbar={<ZoneSelect zones={plan.zones} value={zoneId} onChange={setZoneId} />}
      footer={<PaginationBar {...paging} />}
    >
      <Table className={CARD_TABLE_CLASS}>
        <TableHeader className="max-md:hidden">
          <TableRow>
            <TableHead>{t('field.seat')}</TableHead>
            <TableHead>{t('field.zone')}</TableHead>
            <TableHead>{t('field.seatType')}</TableHead>
            <TableHead>{t('field.status')}</TableHead>
            <RowActionsHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((seat) => {
            const type = seatTypes.get(seat.seatTypeId);
            return (
              <TableRow key={seat.id} className={CARD_ACTION_ROW_CLASS}>
                <TableCell className="font-medium">{t('seat.name', { number: seat.number })}</TableCell>
                <TableCell className={CARD_CELL_WIDE}>
                  <CardCellLabel>{t('field.zone')}</CardCellLabel>
                  {zones.get(seat.zoneId)?.name}
                </TableCell>
                <TableCell className={CARD_CELL_WIDE}>
                  <CardCellLabel>{t('field.seatType')}</CardCellLabel>
                  {type && t('typeWithCapacity', { name: type.name, count: type.capacity })}
                </TableCell>
                <TableCell className={CARD_CELL_CORNER}>
                  <SeatStatus seat={seat} />
                  {seat.pauseReason !== null && (
                    <span className="text-muted-foreground mt-1 block text-xs wrap-anywhere whitespace-normal">
                      {seat.pauseReason}
                    </span>
                  )}
                </TableCell>
                <RowActionsCell>
                  <RowActions menu={<SeatActions seat={seat} />} />
                </RowActionsCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </ListCard>
  );
}

function SeatActions({ seat }: { seat: SeatRow }) {
  const t = useTranslations('floor-plan');
  const [pausing, setPausing] = useState(false);
  const resume = useResumeSeat(seat);
  return (
    <>
      <RowActionsMenu
        label={t('action.menu', { number: seat.number })}
        actions={[
          seat.pauseReason === null
            ? { label: t('action.pause'), icon: Ban, confirms: true, onSelect: () => setPausing(true) }
            : { label: t('action.resume'), icon: RotateCcw, onSelect: () => resume.mutate() },
        ]}
      />
      <PauseSeatDialog seat={seat} open={pausing} onOpenChange={setPausing} />
    </>
  );
}

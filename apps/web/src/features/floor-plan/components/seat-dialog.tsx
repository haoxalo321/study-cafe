'use client';

import type { FloorPlanData, SeatRow } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { InfoList, InfoRow } from '@/components/common/info-list';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useRetainedValue } from '@/lib/hooks/use-retained-value';
import { useResumeSeat } from '../hooks/use-resume-seat';
import { PauseSeatDialog } from './pause-seat-dialog';
import { SeatStatus } from './seat-status';

/** Thông tin một chỗ trên sơ đồ, tạm ngưng hoặc mở lại. */
export function SeatDialog({
  plan,
  seatId,
  onClose,
}: {
  plan: FloorPlanData;
  seatId: string | undefined;
  onClose: () => void;
}) {
  const [pausing, setPausing] = useState<SeatRow>();
  const open = plan.seats.find(({ id }) => id === seatId);
  // Nội dung còn nguyên trong lúc hộp đang đóng dần.
  const seat = useRetainedValue(open);
  return (
    <>
      <Dialog open={!!open} onOpenChange={onClose}>
        <DialogContent>
          {seat && (
            <SeatInfo
              plan={plan}
              seat={seat}
              onClose={onClose}
              onPause={() => {
                onClose();
                setPausing(seat);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      {pausing && <PauseSeatDialog seat={pausing} open onOpenChange={() => setPausing(undefined)} />}
    </>
  );
}

function SeatInfo({
  plan,
  seat,
  onPause,
  onClose,
}: {
  plan: FloorPlanData;
  seat: SeatRow;
  onPause: () => void;
  onClose: () => void;
}) {
  const t = useTranslations('floor-plan');
  const resume = useResumeSeat(seat, onClose);
  const type = plan.seatTypes.find(({ id }) => id === seat.seatTypeId);
  return (
    <>
      <DialogHeader>
        <DialogTitle>{t('seat.name', { number: seat.number })}</DialogTitle>
      </DialogHeader>
      <InfoList columns={2}>
        <InfoRow label={t('field.zone')}>{plan.zones.find(({ id }) => id === seat.zoneId)?.name}</InfoRow>
        <InfoRow label={t('field.seatType')}>{type?.name}</InfoRow>
        <InfoRow label={t('field.capacity')}>{type && t('people', { count: type.capacity })}</InfoRow>
        <InfoRow label={t('field.status')}>
          <SeatStatus seat={seat} />
        </InfoRow>
        <InfoRow label={t('pause.reason')} optional wide>
          {seat.pauseReason}
        </InfoRow>
      </InfoList>
      <DialogFooter className="mt-2" showCancelButton={false}>
        {seat.pauseReason === null ? (
          <Button onClick={onPause}>{t('action.pause')}</Button>
        ) : (
          <Button disabled={resume.isPending} onClick={() => resume.mutate()}>
            {t('action.resume')}
          </Button>
        )}
      </DialogFooter>
    </>
  );
}

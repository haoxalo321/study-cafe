'use client';

import { FULL_TURN, type FloorPlanData, SEAT_NUMBER_MAX } from '@cafe/shared';
import { RotateCcw, RotateCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';
import { OptionSelect } from '@/components/common/option-select';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { type DraftPlan, numberProblem, type SeatInDraft } from '../floor-plan-draft';
import type { DrawnSeat } from '../seat-mark';

const TURN = 45;
const NUMBER_DIGITS = String(SEAT_NUMBER_MAX).length;
const turned = (rotation: number, by: number) => (rotation + by + FULL_TURN) % FULL_TURN;
const toOption = ({ id, name }: { id: string; name: string }) => ({ value: id, label: name });

/** Cột bên của chế độ chỉnh sửa khi đã chọn một chỗ. */
export function SeatPanel({
  plan,
  saved,
  seat,
  onChange,
  onRemove,
  onClose,
}: {
  plan: DraftPlan;
  saved: FloorPlanData;
  seat: SeatInDraft;
  onChange: (change: Partial<DrawnSeat>) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const t = useTranslations('floor-plan');
  const tCommon = useTranslations('common');
  const problem = numberProblem(plan, saved, seat);
  const neighbours = plan.seats.filter(({ id, zoneId }) => id !== seat.id && zoneId === seat.zoneId);
  return (
    <div className="space-y-5">
      <LabelledField label={t('field.seat')} error={problem && t(`edit.number.${problem}`)}>
        {(id) => (
          <Input
            id={id}
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={!!problem}
            value={seat.number || ''}
            onChange={(event) =>
              onChange({ number: Number(event.target.value.replace(/\D/g, '').slice(0, NUMBER_DIGITS)) })
            }
          />
        )}
      </LabelledField>
      <LabelledField label={t('field.zone')}>
        {(id) => (
          <OptionSelect
            id={id}
            className="w-full"
            value={seat.zoneId}
            options={plan.zones.map(toOption)}
            onChange={(zoneId) => zoneId && onChange({ zoneId })}
          />
        )}
      </LabelledField>
      <LabelledField label={t('field.seatType')}>
        {(id) => (
          <OptionSelect
            id={id}
            className="w-full"
            value={seat.seatTypeId}
            options={plan.seatTypes.map(toOption)}
            onChange={(seatTypeId) => seatTypeId && onChange({ seatTypeId })}
          />
        )}
      </LabelledField>
      <LabelledField label={t('edit.right')}>
        {(id) => (
          <OptionSelect
            id={id}
            className="w-full"
            value={seat.rightSeatId ?? undefined}
            allLabel={t('edit.noRight')}
            options={neighbours.map(({ id: value, number }) => ({
              value,
              label: t('seat.name', { number }),
            }))}
            onChange={(rightSeatId) => onChange({ rightSeatId: rightSeatId ?? null })}
          />
        )}
      </LabelledField>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => onChange({ rotation: turned(seat.rotation, -TURN) })}>
          <RotateCcw aria-hidden />
          {t('edit.turnLeft')}
        </Button>
        <Button variant="outline" onClick={() => onChange({ rotation: turned(seat.rotation, TURN) })}>
          <RotateCw aria-hidden />
          {t('edit.turnRight')}
        </Button>
      </div>
      <div className="flex flex-wrap justify-between gap-2 border-t pt-4">
        <Button variant="destructive" onClick={onRemove}>
          {t(seat.version === null ? 'edit.drop' : 'edit.retire')}
        </Button>
        <Button variant="outline" onClick={onClose}>
          {tCommon('close')}
        </Button>
      </div>
    </div>
  );
}

function LabelledField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children(id)}
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}

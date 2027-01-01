'use client';

import {
  SEAT_CAPACITY_MAX,
  SEAT_SHAPES,
  SeatShape,
  type SeatTypeInput,
  type SeatTypeRow,
  seatTypeSchema,
} from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { type DialogControl, FormDialog } from '@/components/common/form-dialog';
import { SelectField, TextField } from '@/components/common/form-field';
import { floorPlanApi, floorPlanKeys } from '../api/floor-plan.api';

interface FormValues {
  name: string;
  capacity: string;
  shape: SeatShape;
}

const EMPTY: FormValues = { name: '', capacity: '1', shape: SeatShape.CHAIR };
const toForm = ({ name, capacity, shape }: SeatTypeRow): FormValues => ({
  name,
  capacity: String(capacity),
  shape,
});
const toInput = ({ capacity, ...rest }: FormValues) => ({ ...rest, capacity: Number(capacity) });
const CAPACITIES = Array.from({ length: SEAT_CAPACITY_MAX }, (_, index) => index + 1);

/** Thêm, sửa loại chỗ (spec 06 BR-3). */
export function SeatTypeDialog({ item: seatType, ...control }: DialogControl & { item?: SeatTypeRow }) {
  const t = useTranslations('floor-plan');
  const label = useTranslations('label');
  return (
    <FormDialog
      {...control}
      title={t(seatType ? 'seatType.edit' : 'seatType.add')}
      values={seatType ? toForm(seatType) : EMPTY}
      schema={seatTypeSchema}
      toInput={toInput}
      save={(input: SeatTypeInput) =>
        seatType
          ? floorPlanApi.updateSeatType(seatType.id, input, seatType.version)
          : floorPlanApi.createSeatType(input)
      }
      invalidate={[floorPlanKeys.all]}
      successMessage={t(seatType ? 'done.seatTypeSaved' : 'done.seatTypeAdded')}
    >
      {(form) => (
        <>
          <TextField form={form} name="name" label={t('seatType.name')} autoComplete="off" />
          <SelectField
            form={form}
            name="capacity"
            label={t('field.capacity')}
            options={CAPACITIES.map((count) => ({ value: String(count), label: t('people', { count }) }))}
          />
          <SelectField
            form={form}
            name="shape"
            label={t('seatType.shape')}
            options={SEAT_SHAPES.map((shape) => ({ value: shape, label: label(`seatShape.${shape}`) }))}
          />
        </>
      )}
    </FormDialog>
  );
}

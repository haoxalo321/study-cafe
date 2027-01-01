'use client';

import { type PauseSeatInput, pauseSeatSchema, type SeatRow } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { type DialogControl, FormDialog } from '@/components/common/form-dialog';
import { TextField } from '@/components/common/form-field';
import { floorPlanApi, floorPlanKeys } from '../api/floor-plan.api';

const EMPTY: PauseSeatInput = { reason: '' };

/** Tạm ngưng một chỗ, bắt buộc ghi lý do (spec 06 BR-5). */
export function PauseSeatDialog({
  seat: { id, number },
  ...control
}: DialogControl & { seat: Pick<SeatRow, 'id' | 'number'> }) {
  const t = useTranslations('floor-plan');
  return (
    <FormDialog
      {...control}
      title={t('pause.title', { number })}
      values={EMPTY}
      schema={pauseSeatSchema}
      save={(input: PauseSeatInput) => floorPlanApi.pause(id, input)}
      invalidate={[floorPlanKeys.all]}
      successMessage={t('done.paused', { number })}
      submitLabel={t('action.pause')}
    >
      {(form) => (
        <TextField
          form={form}
          name="reason"
          label={t('pause.reason')}
          placeholder={t('pause.reasonExample')}
          autoComplete="off"
        />
      )}
    </FormDialog>
  );
}

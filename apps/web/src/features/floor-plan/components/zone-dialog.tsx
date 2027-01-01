'use client';

import { type ZoneInput, type ZoneRow, zoneSchema } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { type DialogControl, FormDialog } from '@/components/common/form-dialog';
import { TextField } from '@/components/common/form-field';
import { floorPlanApi, floorPlanKeys } from '../api/floor-plan.api';

/** Thêm khu, đổi tên khu. */
export function ZoneDialog({ item: zone, ...control }: DialogControl & { item?: ZoneRow }) {
  const t = useTranslations('floor-plan');
  return (
    <FormDialog
      {...control}
      title={t(zone ? 'zone.edit' : 'zone.add')}
      values={{ name: zone?.name ?? '' }}
      schema={zoneSchema}
      save={(input: ZoneInput) =>
        zone ? floorPlanApi.updateZone(zone.id, input, zone.version) : floorPlanApi.createZone(input)
      }
      invalidate={[floorPlanKeys.all]}
      successMessage={t(zone ? 'done.zoneSaved' : 'done.zoneAdded')}
    >
      {(form) => <TextField form={form} name="name" label={t('zone.name')} autoComplete="off" />}
    </FormDialog>
  );
}

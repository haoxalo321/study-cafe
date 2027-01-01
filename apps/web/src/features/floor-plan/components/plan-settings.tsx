'use client';

import type { SeatRow } from '@cafe/shared';
import { Pencil, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ComponentType, useId, useState } from 'react';
import type { DialogControl } from '@/components/common/form-dialog';
import { OptionSelect } from '@/components/common/option-select';
import { RowIconButton } from '@/components/common/row-actions';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { NEW_RECORD } from '@/lib/hooks/use-sub-page';
import type { DraftPlan } from '../floor-plan-draft';
import { SeatTypeDialog } from './seat-type-dialog';
import { ZoneDialog } from './zone-dialog';

/** Cột bên của chế độ chỉnh sửa khi chưa chọn chỗ nào: khu, loại chỗ, chỗ đã ngưng dùng. Khu và loại chỗ được lưu ngay. */
export function PlanSettings({ plan, onReuse }: { plan: DraftPlan; onReuse: (seat: SeatRow) => void }) {
  const t = useTranslations('floor-plan');
  const reuseId = useId();
  return (
    <div className="space-y-6">
      <p className="text-muted-foreground text-sm">{t('edit.hint')}</p>
      <NamedList title={t('zone.title')} addLabel={t('zone.add')} items={plan.zones} Dialog={ZoneDialog} />
      <NamedList
        title={t('seatType.title')}
        addLabel={t('seatType.add')}
        items={plan.seatTypes}
        detail={({ capacity }) => t('people', { count: capacity })}
        Dialog={SeatTypeDialog}
      />
      {plan.retiredSeats.length > 0 && (
        <Field>
          <FieldLabel htmlFor={reuseId}>{t('edit.reuse')}</FieldLabel>
          <OptionSelect
            id={reuseId}
            className="w-full"
            value={undefined}
            placeholder={t('edit.reusePick')}
            options={plan.retiredSeats.map(({ id, number }) => ({
              value: id,
              label: t('seat.name', { number }),
            }))}
            onChange={(id) => {
              const seat = plan.retiredSeats.find((row) => row.id === id);
              if (seat) onReuse(seat);
            }}
          />
        </Field>
      )}
    </div>
  );
}

function NamedList<TItem extends { id: string; name: string }>({
  title,
  addLabel,
  items,
  detail,
  Dialog,
}: {
  title: string;
  addLabel: string;
  items: readonly TItem[];
  detail?: (item: TItem) => string;
  Dialog: ComponentType<DialogControl & { item?: TItem }>;
}) {
  const t = useTranslations('floor-plan');
  const titleId = useId();
  /** Mã mục đang sửa, hoặc `NEW_RECORD`. */
  const [opened, setOpened] = useState<string>();
  return (
    <section aria-labelledby={titleId}>
      <div className="flex items-center justify-between gap-2">
        <h2 id={titleId} className="text-sm font-semibold">
          {title}
        </h2>
        <Button size="sm" variant="outline" className="max-md:h-10" onClick={() => setOpened(NEW_RECORD)}>
          <Plus aria-hidden />
          {addLabel}
        </Button>
      </div>
      <ul className="mt-2 max-h-80 divide-y overflow-y-auto">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 py-1 text-sm">
            <span className="min-w-0 flex-1 wrap-anywhere">{item.name}</span>
            {detail && <span className="text-muted-foreground shrink-0">{detail(item)}</span>}
            <RowIconButton
              icon={Pencil}
              title={t('action.edit')}
              label={t('action.editNamed', { name: item.name })}
              onClick={() => setOpened(item.id)}
            />
          </li>
        ))}
      </ul>
      {opened && (
        <Dialog
          item={items.find(({ id }) => id === opened)}
          open
          onOpenChange={(open) => !open && setOpened(undefined)}
        />
      )}
    </section>
  );
}

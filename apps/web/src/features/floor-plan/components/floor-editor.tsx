'use client';

import type { FloorPlanData } from '@cafe/shared';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmAction } from '@/components/common/confirm-action';
import { StaleVersionNotice } from '@/components/common/stale-version-notice';
import { Button } from '@/components/ui/button';
import { applyApiError, isStaleVersion } from '@/lib/api/use-form-error';
import { useBeforeUnload } from '@/lib/hooks/use-before-unload';
import { useToastMutation } from '@/lib/hooks/use-toast-mutation';
import { floorPlanApi, floorPlanKeys } from '../api/floor-plan.api';
import {
  applyDraft,
  changeSeat,
  EMPTY_DRAFT,
  isChanged,
  moveLabel,
  newSeat,
  numberProblem,
  removeSeat,
  reuseSeat,
  toSaveInput,
} from '../floor-plan-draft';
import { centerOf } from '../geometry';
import { usePausedMarks } from '../hooks/use-paused-marks';
import { useZoneView } from '../hooks/use-zone-view';
import type { DrawnSeat } from '../seat-mark';
import { FloorMap } from './floor-map';
import { PlanSettings } from './plan-settings';
import { SeatPanel } from './seat-panel';
import { ZoneSelect } from './zone-select';

/** Chỉnh sửa sơ đồ (spec 06 §5). Chưa nhấn Lưu thì chưa có gì thay đổi. */
export function FloorEditor({ plan: saved, onClose }: { plan: FloorPlanData; onClose: () => void }) {
  const t = useTranslations('floor-plan');
  const tCommon = useTranslations('common');
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [selectedId, setSelectedId] = useState<string>();
  const [staleMessage, setStaleMessage] = useState<string>();
  const plan = useMemo(() => applyDraft(saved, draft), [saved, draft]);
  // Khung nhìn tính theo sơ đồ đã lưu, để hình không trôi theo chỗ đang kéo.
  const zone = useZoneView(saved);
  const { marks } = usePausedMarks(plan.seats);
  const selected = plan.seats.find(({ id }) => id === selectedId);
  const changed = isChanged(draft);
  useBeforeUnload(changed);
  const save = useToastMutation<void>({
    mutationFn: () => floorPlanApi.save(toSaveInput(draft, saved)),
    successMessage: t('done.saved'),
    invalidate: [floorPlanKeys.all],
    onSuccess: onClose,
    handleError: false,
  });

  const change = (seatId: string, next: Partial<DrawnSeat>) => {
    const seat = plan.seats.find(({ id }) => id === seatId);
    if (seat) setDraft(changeSeat(draft, seat, next));
  };

  function add() {
    const [firstZone] = saved.zones;
    const [firstType] = saved.seatTypes;
    if (!firstZone || !firstType) {
      toast.error(t('edit.needZoneAndType'));
      return;
    }
    const like = selected ??
      plan.seats.find(({ zoneId }) => zoneId === zone.id) ?? {
        zoneId: zone.id ?? firstZone.id,
        seatTypeId: firstType.id,
        rotation: 0,
      };
    const seat = newSeat(plan, saved, like, selected ?? centerOf(zone.view));
    if (!seat) {
      toast.error(t('edit.full'));
      return;
    }
    setDraft(changeSeat(draft, seat, {}));
    setSelectedId(seat.id);
  }

  async function submit() {
    // Trùng số thì cả hai chỗ đều sai: đưa về chỗ vừa sửa, không phải chỗ có số đó từ trước.
    const wrong = [...(selected ? [selected] : []), ...draft.seats.values()].find((seat) =>
      numberProblem(plan, saved, seat),
    );
    if (wrong) {
      setSelectedId(wrong.id);
      toast.error(t('edit.fixNumber'));
      return;
    }
    try {
      await save.mutateAsync();
    } catch (error) {
      if (isStaleVersion(error)) setStaleMessage(error.message);
      else applyApiError(error);
    }
  }

  return (
    <div className="bg-card rounded-xl border shadow-xs">
      <div className="flex flex-wrap items-center gap-2 border-b p-3 max-md:[&_[data-size]]:h-10">
        <ZoneSelect zones={saved.zones} value={zone.id} onChange={zone.select} />
        <Button variant="outline" onClick={add}>
          <Plus aria-hidden />
          {t('edit.add')}
        </Button>
        <div className="ml-auto flex gap-2">
          {changed ? (
            <ConfirmAction
              trigger={<Button variant="outline">{t('edit.discard')}</Button>}
              title={t('edit.discardTitle')}
              description={t('edit.discardDescription')}
              confirmLabel={t('edit.discard')}
              destructive
              onConfirm={async () => onClose()}
            />
          ) : (
            <Button variant="outline" onClick={onClose}>
              {tCommon('close')}
            </Button>
          )}
          <Button disabled={!changed || save.isPending} onClick={() => void submit()}>
            {tCommon(save.isPending ? 'saving' : 'save')}
          </Button>
        </div>
      </div>
      {staleMessage && (
        <div className="px-3 pb-3">
          <StaleVersionNotice
            message={staleMessage}
            onReloaded={() => {
              setDraft(EMPTY_DRAFT);
              setStaleMessage(undefined);
            }}
          />
        </div>
      )}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_19rem]">
        <FloorMap
          plan={plan}
          view={zone.view}
          marks={marks}
          selectedIds={selected && new Set([selected.id])}
          onSelect={setSelectedId}
          editing={{
            moveSeat: change,
            moveZone: (id, to) => setDraft(moveLabel(draft, id, to)),
          }}
        />
        <aside className="border-t p-4 lg:border-t-0 lg:border-l">
          {selected ? (
            <SeatPanel
              plan={plan}
              saved={saved}
              seat={selected}
              onChange={(next) => change(selected.id, next)}
              onRemove={() => setDraft(removeSeat(draft, selected))}
              onClose={() => setSelectedId(undefined)}
            />
          ) : (
            <PlanSettings
              plan={plan}
              onReuse={(seat) => {
                setDraft(reuseSeat(draft, seat));
                setSelectedId(seat.id);
              }}
            />
          )}
        </aside>
      </div>
    </div>
  );
}

'use client';

import { type FloorPlanData, Permission } from '@cafe/shared';
import { Armchair, Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EmptyPanel } from '@/components/common/empty-panel';
import { LoadError } from '@/components/common/load-error';
import { PageHeader } from '@/components/common/page-header';
import { PageTabsList } from '@/components/common/page-tabs';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsTrigger } from '@/components/ui/tabs';
import { ROUTES, SUB_PAGE } from '@/config/routes';
import { usePermission } from '@/lib/auth/current-user-context';
import { QUERY_BOOL } from '@/lib/hooks/use-list-params';
import { useSubPage } from '@/lib/hooks/use-sub-page';
import { useToastMutation } from '@/lib/hooks/use-toast-mutation';
import { floorPlanApi, floorPlanKeys } from '../api/floor-plan.api';
import { useFloorPlan } from '../hooks/use-floor-plan';
import { useOpenGroup } from '../hooks/use-open-group';
import { FloorEditor } from './floor-editor';
import { FloorPlanView } from './floor-plan-view';
import { SeatDialog } from './seat-dialog';
import { SeatTable } from './seat-table';

const PlanTab = { MAP: 'map', LIST: 'list' } as const;

/** Trang Sơ đồ quán (spec 06): xem, tạm ngưng chỗ, chủ quán chỉnh sửa. */
export function FloorPlan() {
  const t = useTranslations('floor-plan');
  const canEdit = usePermission(Permission.SEAT_UPDATE);
  const { page, open, close } = useSubPage();
  const { data, error, refetch } = useFloorPlan();
  const isEmpty = data?.seats.length === 0;
  const editing = canEdit && !!data && page === SUB_PAGE.EDIT;

  return (
    <>
      <PageHeader
        title={t(editing ? 'edit.open' : 'title')}
        back={editing ? { href: ROUTES.FLOOR_PLAN, label: t('title') } : undefined}
        actions={
          canEdit &&
          data &&
          !editing && (
            <Button
              variant={isEmpty ? 'outline' : 'default'}
              onClick={() => open(SUB_PAGE.EDIT, QUERY_BOOL.TRUE)}
            >
              <Pencil aria-hidden />
              {t('edit.open')}
            </Button>
          )
        }
      />
      {data ? (
        editing ? (
          <FloorEditor plan={data} onClose={close} />
        ) : isEmpty ? (
          <EmptyPlan canEdit={canEdit} />
        ) : (
          <PlanTabs plan={data} />
        )
      ) : error ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <Skeleton className="aspect-5/3 max-h-[max(26rem,calc(100dvh-21.5rem))] w-full rounded-xl" />
      )}
    </>
  );
}

function PlanTabs({ plan }: { plan: FloorPlanData }) {
  const t = useTranslations('floor-plan');
  const [seatId, setSeatId] = useState<string>();
  const open = useOpenGroup(plan.seats);
  return (
    <>
      <Tabs defaultValue={PlanTab.MAP} className="gap-4">
        <PageTabsList>
          <TabsTrigger value={PlanTab.MAP} className="px-3">
            {t('tab.map')}
          </TabsTrigger>
          <TabsTrigger value={PlanTab.LIST} className="px-3">
            {t('tab.list')}
          </TabsTrigger>
        </PageTabsList>
        <TabsContent value={PlanTab.MAP}>
          <FloorPlanView plan={plan} groups={[open]} onSelect={setSeatId} />
        </TabsContent>
        <TabsContent value={PlanTab.LIST}>
          <SeatTable plan={plan} />
        </TabsContent>
      </Tabs>
      <SeatDialog plan={plan} seatId={seatId} onClose={() => setSeatId(undefined)} />
    </>
  );
}

function EmptyPlan({ canEdit }: { canEdit: boolean }) {
  const t = useTranslations('floor-plan');
  const create = useToastMutation<void>({
    mutationFn: floorPlanApi.createSample,
    successMessage: t('done.sample'),
    invalidate: [floorPlanKeys.all],
  });
  return (
    <EmptyPanel
      icon={Armchair}
      title={t('empty.title')}
      description={t(canEdit ? 'empty.owner' : 'empty.staff')}
      action={
        canEdit && (
          <Button disabled={create.isPending} onClick={() => create.mutate()}>
            {t('empty.sample')}
          </Button>
        )
      }
    />
  );
}

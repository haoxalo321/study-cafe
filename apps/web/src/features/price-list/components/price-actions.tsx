'use client';

import { CircleOff, Pencil, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ComponentType } from 'react';
import { ConfirmAction } from '@/components/common/confirm-action';
import { RowActionsMenu } from '@/components/common/row-actions';
import { useMenuDialog } from '@/lib/hooks/use-menu-dialog';
import { useToastMutation } from '@/lib/hooks/use-toast-mutation';
import { type PriceApi, priceListKeys } from '../api/price-list.api';
import type { PriceDialogProps } from './price-form-dialog';

const PriceAction = { EDIT: 'edit', STOP: 'stop' } as const;
type PriceAction = (typeof PriceAction)[keyof typeof PriceAction];

/** Menu ⋯ của một dòng bảng giá, chỉ chủ quán thấy. */
export function PriceActions<TItem extends { id: string; name: string; stopped: boolean }>({
  item,
  api,
  Dialog,
}: {
  item: TItem;
  api: Pick<PriceApi<TItem, never>, 'stopSelling' | 'resumeSelling'>;
  Dialog: ComponentType<PriceDialogProps<TItem>>;
}) {
  const t = useTranslations('price-list');
  const { openDialog, dialogProps } = useMenuDialog<PriceAction>();
  const invalidate = [priceListKeys.all];
  const { name } = item;
  const stop = useToastMutation({
    mutationFn: () => api.stopSelling(item.id),
    successMessage: t('done.stopped', { name }),
    invalidate,
  });
  const resume = useToastMutation<void>({
    mutationFn: () => api.resumeSelling(item.id),
    successMessage: t('done.resumed', { name }),
    invalidate,
  });

  return (
    <>
      <RowActionsMenu
        label={t('action.menu', { name })}
        actions={[
          { label: t('action.edit'), icon: Pencil, onSelect: () => openDialog(PriceAction.EDIT) },
          item.stopped
            ? { label: t('action.resume'), icon: RotateCcw, onSelect: () => resume.mutate() }
            : {
                label: t('action.stop'),
                icon: CircleOff,
                onSelect: () => openDialog(PriceAction.STOP),
                confirms: true,
                destructive: true,
              },
        ]}
      />
      <Dialog item={item} {...dialogProps(PriceAction.EDIT)} />
      <ConfirmAction
        title={t('stop.title', { name })}
        description={t('stop.description')}
        confirmLabel={t('action.stop')}
        destructive
        onConfirm={() => stop.mutateAsync(undefined)}
        {...dialogProps(PriceAction.STOP)}
      />
    </>
  );
}

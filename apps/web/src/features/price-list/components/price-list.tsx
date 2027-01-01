'use client';

import { useTranslations } from 'next-intl';
import { PageHeader } from '@/components/common/page-header';
import { extraItemsApi, priceListKeys, ticketTypesApi } from '../api/price-list.api';
import { useDurationText } from '../hooks/use-duration-text';
import { ExtraItemDialog } from './extra-item-dialog';
import { PriceTable } from './price-table';
import { TicketTypeDialog } from './ticket-type-dialog';

/** Bảng giá (spec 03): combo giờ và đồ bán thêm. */
export function PriceList() {
  const t = useTranslations('price-list');
  const durationText = useDurationText();
  return (
    <>
      <PageHeader title={t('title')} />
      <div className="space-y-6">
        <PriceTable
          title={t('ticketType.title')}
          nameLabel={t('field.ticketType')}
          addLabel={t('ticketType.add')}
          emptyText={t('ticketType.empty')}
          queryKey={priceListKeys.ticketTypes()}
          api={ticketTypesApi}
          columns={[
            { label: t('field.duration'), value: (item) => durationText(item.durationMinutes) },
            { label: t('field.drinks'), value: (item) => t('drinks', { count: item.drinkCount }) },
          ]}
          detail={(item) => item.description}
          Dialog={TicketTypeDialog}
        />
        <PriceTable
          title={t('extraItem.title')}
          nameLabel={t('field.extraItem')}
          addLabel={t('extraItem.add')}
          emptyText={t('extraItem.empty')}
          queryKey={priceListKeys.extraItems()}
          api={extraItemsApi}
          searchLabel={t('extraItem.search')}
          Dialog={ExtraItemDialog}
        />
      </div>
    </>
  );
}

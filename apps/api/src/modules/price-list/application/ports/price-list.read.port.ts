import type { ExtraItemRow, TicketTypeItem } from '@cafe/shared';

export const PRICE_LIST_READ = Symbol('PRICE_LIST_READ');

export interface PriceListFilter {
  /** Kèm mục đã ngừng bán, xếp cuối (spec 03 BR-4). */
  withStopped: boolean;
}

export interface PriceListReadPort {
  /** Theo giá, rồi theo tên (BR-5). */
  ticketTypes(filter: PriceListFilter): Promise<TicketTypeItem[]>;
  /** Theo tên. */
  extraItems(filter: PriceListFilter): Promise<ExtraItemRow[]>;
}

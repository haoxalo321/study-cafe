import { Inject, Injectable } from '@nestjs/common';
import { type ExtraItemRow, hasPermission, Permission, type TicketTypeItem } from '@cafe/shared';
import type { Actor } from '../../../common/access/actor.js';
import { PRICE_LIST_READ, type PriceListReadPort } from './ports/price-list.read.port.js';

/** Chỉ người sửa được bảng giá mới thấy mục đã ngừng bán (spec 03 BR-4). */
const filterFor = ({ role }: Actor) => ({ withStopped: hasPermission(role, Permission.PRICE_UPDATE) });

@Injectable()
export class PriceListQueries {
  constructor(@Inject(PRICE_LIST_READ) private readonly read: PriceListReadPort) {}

  ticketTypes(actor: Actor): Promise<TicketTypeItem[]> {
    return this.read.ticketTypes(filterFor(actor));
  }

  extraItems(actor: Actor): Promise<ExtraItemRow[]> {
    return this.read.extraItems(filterFor(actor));
  }
}

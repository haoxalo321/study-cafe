import { Inject, Injectable } from '@nestjs/common';
import { PRICE_LIST_READ, type PriceListReadPort } from './ports/price-list.read.port.js';

/** Cho module khác: tra bảng giá. */
@Injectable()
export class PriceListFacade {
  constructor(@Inject(PRICE_LIST_READ) private readonly prices: PriceListReadPort) {}

  /** null = không có combo này hoặc đã ngừng bán. */
  ticketNameOnSale(id: string): Promise<string | null> {
    return this.prices.ticketNameOnSale(id);
  }
}

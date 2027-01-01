import { Injectable } from '@nestjs/common';
import { DEFAULT_LOCALE, type ExtraItemRow, type TicketTypeItem } from '@cafe/shared';
import { PrismaService } from '../../../../core/database/prisma.service.js';
import type { PriceListFilter, PriceListReadPort } from '../../application/ports/price-list.read.port.js';

const COLUMNS = { id: true, name: true, price: true, stoppedAt: true, updatedAt: true } as const;
/** Database xếp theo mã ký tự: "Bánh" đứng sau "Bento". Danh sách trả đủ một lần nên xếp ở đây. */
const byName = new Intl.Collator(DEFAULT_LOCALE).compare;
/** Mục ngừng bán xuống cuối (BR-4). */
const sellingFirst = (a: ExtraItemRow, b: ExtraItemRow) => Number(a.stopped) - Number(b.stopped);

const whereOf = ({ withStopped }: PriceListFilter) => (withStopped ? {} : { stoppedAt: null });

const toRow = <T extends { stoppedAt: Date | null; updatedAt: Date }>({
  stoppedAt,
  updatedAt,
  ...row
}: T) => ({
  ...row,
  stopped: stoppedAt !== null,
  version: updatedAt.toISOString(),
});

@Injectable()
export class PriceListReadRepository implements PriceListReadPort {
  constructor(private readonly prisma: PrismaService) {}

  async ticketTypes(filter: PriceListFilter): Promise<TicketTypeItem[]> {
    const rows = await this.prisma.ticketType.findMany({
      where: whereOf(filter),
      select: { ...COLUMNS, description: true, durationMinutes: true, drinkCount: true },
    });
    return rows.map(toRow).sort((a, b) => sellingFirst(a, b) || a.price - b.price || byName(a.name, b.name));
  }

  async ticketNameOnSale(id: string): Promise<string | null> {
    const row = await this.prisma.ticketType.findFirst({
      where: { id, stoppedAt: null },
      select: { name: true },
    });
    return row && row.name;
  }

  async extraItems(filter: PriceListFilter): Promise<ExtraItemRow[]> {
    const rows = await this.prisma.extraItem.findMany({
      where: whereOf(filter),
      select: COLUMNS,
    });
    return rows.map(toRow).sort((a, b) => sellingFirst(a, b) || byName(a.name, b.name));
  }
}

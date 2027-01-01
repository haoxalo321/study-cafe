import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { CreateExtraItemInput, CreateTicketTypeInput } from '@cafe/shared';
import { translateUnique } from '../../../../core/database/prisma-errors.js';
import type { PrismaTxHost } from '../../../../core/database/prisma-tx.js';
import type { PriceListRepositoryPort } from '../../application/ports/price-list.repository.port.js';
import { PriceNameTakenError } from '../../domain/price-list.errors.js';

/** Phần của Prisma mà hai bảng giá cùng dùng. */
interface PriceTable<TInput> {
  count(args: { where: { id: string } }): Promise<number>;
  create(args: { data: TInput }): Promise<unknown>;
  update(args: { where: { id: string }; data: Partial<TInput> }): Promise<unknown>;
  updateMany(args: {
    where: { id: string; stoppedAt: null | { not: null } };
    data: { stoppedAt: Date | null };
  }): Promise<unknown>;
}

/** Combo giờ và đồ bán thêm lưu giống nhau, chỉ khác bảng. */
abstract class PriceListRepository<TInput> implements PriceListRepositoryPort<TInput> {
  /** Đọc lại ở mỗi lần gọi: bảng phải thuộc transaction đang chạy. */
  protected abstract get table(): PriceTable<TInput>;

  async exists(id: string): Promise<boolean> {
    return (await this.table.count({ where: { id } })) > 0;
  }

  async add(data: TInput): Promise<void> {
    await translateUnique(
      () => this.table.create({ data }),
      () => new PriceNameTakenError(),
    );
  }

  async update(id: string, data: Partial<TInput>): Promise<void> {
    await translateUnique(
      () => this.table.update({ where: { id }, data }),
      () => new PriceNameTakenError(),
    );
  }

  async stopSelling(id: string, at: Date): Promise<void> {
    await this.table.updateMany({ where: { id, stoppedAt: null }, data: { stoppedAt: at } });
  }

  async resumeSelling(id: string): Promise<void> {
    await this.table.updateMany({ where: { id, stoppedAt: { not: null } }, data: { stoppedAt: null } });
  }
}

@Injectable()
export class TicketTypeRepository extends PriceListRepository<CreateTicketTypeInput> {
  constructor(private readonly txHost: TransactionHost) {
    super();
  }

  protected get table() {
    return (this.txHost as PrismaTxHost).tx.ticketType;
  }
}

@Injectable()
export class ExtraItemRepository extends PriceListRepository<CreateExtraItemInput> {
  constructor(private readonly txHost: TransactionHost) {
    super();
  }

  protected get table() {
    return (this.txHost as PrismaTxHost).tx.extraItem;
  }
}

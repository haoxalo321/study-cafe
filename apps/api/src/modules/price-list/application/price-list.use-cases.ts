import type { CreateExtraItemInput, CreateTicketTypeInput } from '@cafe/shared';
import type { ClockPort } from '../../../common/ports/clock.port.js';
import type {
  RecordVersionPort,
  SeenVersion,
  VersionedRecord,
} from '../../../common/ports/record-version.port.js';
import type { TransactionPort } from '../../../common/ports/transaction.port.js';
import { PriceNotFoundError } from '../domain/price-list.errors.js';
import type { PriceListRepositoryPort } from './ports/price-list.repository.port.js';

/** Combo giờ và đồ bán thêm có cùng các thao tác, chỉ khác nơi lưu. Module tạo một bản cho mỗi danh sách. */
export class PriceListCommands<TInput> {
  constructor(
    private readonly record: VersionedRecord,
    private readonly prices: PriceListRepositoryPort<TInput>,
    private readonly versions: RecordVersionPort,
    private readonly tx: TransactionPort,
    private readonly clock: ClockPort,
  ) {}

  create(input: TInput): Promise<void> {
    return this.tx.run(() => this.prices.add(input));
  }

  /** Giá mới không ảnh hưởng khách đang ngồi: lượt ngồi chép giá lúc check-in (spec 03 BR-6). */
  update(id: string, patch: Partial<TInput>, seen: SeenVersion): Promise<void> {
    return this.tx.run(async () => {
      await this.versions.open(this.record, id, seen, () => this.require(id));
      await this.prices.update(id, patch);
    });
  }

  stopSelling(id: string): Promise<void> {
    return this.tx.run(async () => {
      await this.require(id);
      await this.prices.stopSelling(id, this.clock.now());
    });
  }

  resumeSelling(id: string): Promise<void> {
    return this.tx.run(async () => {
      await this.require(id);
      await this.prices.resumeSelling(id);
    });
  }

  private async require(id: string): Promise<void> {
    if (!(await this.prices.exists(id))) throw new PriceNotFoundError();
  }
}

export class TicketTypeCommands extends PriceListCommands<CreateTicketTypeInput> {}
export class ExtraItemCommands extends PriceListCommands<CreateExtraItemInput> {}

import { Module, type Provider } from '@nestjs/common';
import { CLOCK, type ClockPort } from '../../common/ports/clock.port.js';
import {
  RECORD_VERSION,
  type RecordVersionPort,
  VersionedRecord,
} from '../../common/ports/record-version.port.js';
import { TRANSACTION, type TransactionPort } from '../../common/ports/transaction.port.js';
import { PRICE_LIST_READ } from './application/ports/price-list.read.port.js';
import {
  EXTRA_ITEM_REPOSITORY,
  type PriceListRepositoryPort,
  TICKET_TYPE_REPOSITORY,
} from './application/ports/price-list.repository.port.js';
import { PriceListFacade } from './application/price-list.facade.js';
import { PriceListQueries } from './application/price-list.queries.js';
import {
  ExtraItemCommands,
  PriceListCommands,
  TicketTypeCommands,
} from './application/price-list.use-cases.js';
import { PriceListReadRepository } from './infrastructure/persistence/price-list.read.repository.js';
import {
  ExtraItemRepository,
  TicketTypeRepository,
} from './infrastructure/persistence/price-list.repository.js';
import { ExtraItemController } from './presentation/extra-item.controller.js';
import { TicketTypeController } from './presentation/ticket-type.controller.js';

/** Cùng một lớp thao tác, mỗi danh sách một nơi lưu. */
const commandsProvider = <TInput>(
  Commands: new (
    ...args: ConstructorParameters<typeof PriceListCommands<TInput>>
  ) => PriceListCommands<TInput>,
  record: VersionedRecord,
  repository: symbol,
): Provider => ({
  provide: Commands,
  inject: [repository, RECORD_VERSION, TRANSACTION, CLOCK],
  useFactory: (
    prices: PriceListRepositoryPort<TInput>,
    versions: RecordVersionPort,
    tx: TransactionPort,
    clock: ClockPort,
  ) => new Commands(record, prices, versions, tx, clock),
});

@Module({
  controllers: [TicketTypeController, ExtraItemController],
  providers: [
    PriceListQueries,
    PriceListFacade,
    { provide: PRICE_LIST_READ, useClass: PriceListReadRepository },
    { provide: TICKET_TYPE_REPOSITORY, useClass: TicketTypeRepository },
    { provide: EXTRA_ITEM_REPOSITORY, useClass: ExtraItemRepository },
    commandsProvider(TicketTypeCommands, VersionedRecord.TICKET_TYPE, TICKET_TYPE_REPOSITORY),
    commandsProvider(ExtraItemCommands, VersionedRecord.EXTRA_ITEM, EXTRA_ITEM_REPOSITORY),
  ],
  exports: [PriceListFacade],
})
export class PriceListModule {}

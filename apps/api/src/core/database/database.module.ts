import { Global, Module } from '@nestjs/common';
import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { ClsModule } from 'nestjs-cls';
import { ACTING_USER } from '../../common/ports/acting-user.port.js';
import { RECORD_VERSION } from '../../common/ports/record-version.port.js';
import { TRANSACTION } from '../../common/ports/transaction.port.js';
import { newRequestId, type RequestWithId } from '../logger/request-id.js';
import { ClsActingUser } from './audit-context.js';
import { ClsTransactionAdapter } from './cls-transaction.adapter.js';
import { DatabaseLimits } from './database-limits.js';
import { IdempotencyKeys } from './idempotency-keys.js';
import { PrismaService } from './prisma.service.js';
import { RecordVersionAdapter } from './record-version.adapter.js';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
class PrismaModule {}

@Global()
@Module({
  imports: [
    PrismaModule,
    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
        // Cùng mã với dòng log request (`requestLog` chạy trước) — logger đọc lại qua CLS.
        generateId: true,
        idGenerator: (req: RequestWithId) => req.requestId ?? newRequestId(),
      },
      plugins: [
        new ClsPluginTransactional({
          imports: [PrismaModule],
          adapter: new TransactionalAdapterPrisma<PrismaService>({ prismaInjectionToken: PrismaService }),
        }),
      ],
    }),
  ],
  providers: [
    DatabaseLimits,
    { provide: TRANSACTION, useClass: ClsTransactionAdapter },
    { provide: RECORD_VERSION, useClass: RecordVersionAdapter },
    { provide: ACTING_USER, useClass: ClsActingUser },
    IdempotencyKeys,
  ],
  exports: [PrismaModule, TRANSACTION, RECORD_VERSION, ACTING_USER, IdempotencyKeys],
})
export class DatabaseModule {}

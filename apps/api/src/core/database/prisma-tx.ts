import type { TransactionHost } from '@nestjs-cls/transactional';
import type { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import type { PrismaService } from './prisma.service.js';

/**
 * Kiểu inject cho adapter persistence: `txHost.tx` là Prisma client hiện hành —
 * tự nằm trong transaction nếu command đang chạy trong TransactionPort.run.
 */
export type PrismaTxHost = TransactionHost<TransactionalAdapterPrisma<PrismaService>>;

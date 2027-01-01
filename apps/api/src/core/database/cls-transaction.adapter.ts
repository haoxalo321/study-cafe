import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { TransactionPort } from '../../common/ports/transaction.port.js';
import { auditContextSql } from './audit-context.js';
import type { PrismaTxHost } from './prisma-tx.js';

@Injectable()
export class ClsTransactionAdapter implements TransactionPort {
  private readonly txHost: PrismaTxHost;

  constructor(txHost: TransactionHost) {
    this.txHost = txHost as PrismaTxHost;
  }

  run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.txHost.isTransactionActive()) return this.txHost.withTransaction(fn);
    return this.txHost.withTransaction(async () => {
      const context = auditContextSql();
      if (context) await this.txHost.tx.$queryRaw(context);
      return fn();
    });
  }
}

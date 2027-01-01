import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { PrismaTxHost } from '../../../../core/database/prisma-tx.js';
import type { EmailLogRepositoryPort } from '../../application/ports/email-log.repository.port.js';
import type { EmailKind, EmailStatus } from '../../domain/email-log.js';

@Injectable()
export class EmailLogRepository implements EmailLogRepositoryPort {
  private readonly txHost: PrismaTxHost;

  constructor(txHost: TransactionHost) {
    this.txHost = txHost as PrismaTxHost;
  }

  async add(log: Parameters<EmailLogRepositoryPort['add']>[0]): Promise<void> {
    await this.txHost.tx.emailLog.create({ data: log });
  }

  async latest(userIds: readonly string[], kind: EmailKind): Promise<Map<string, EmailStatus>> {
    if (userIds.length === 0) return new Map();
    const rows = await this.txHost.tx.emailLog.findMany({
      where: { userId: { in: [...userIds] }, kind },
      orderBy: [{ userId: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
      distinct: ['userId'],
      select: { userId: true, status: true },
    });
    return new Map(rows.map((row) => [row.userId, row.status]));
  }
}

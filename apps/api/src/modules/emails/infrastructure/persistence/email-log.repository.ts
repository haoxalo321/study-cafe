import { Injectable } from '@nestjs/common';
import type { EmailKind, EmailStatus } from '@cafe/shared';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { PrismaTxHost } from '../../../../core/database/prisma-tx.js';
import type { EmailLogRepositoryPort } from '../../application/ports/email-log.repository.port.js';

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
  async find(id: string): ReturnType<EmailLogRepositoryPort['find']> {
    const { tx } = this.txHost;
    const log = await tx.emailLog.findUnique({ where: { id }, select: { userId: true, kind: true } });
    if (!log) return null;
    const latest = await tx.emailLog.findFirst({
      where: log,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { id: true },
    });
    return { ...log, isLatest: latest?.id === id };
  }
}

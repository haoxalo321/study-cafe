import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { PrismaTxHost } from '../../../../core/database/prisma-tx.js';
import type { LoginAttemptRepositoryPort } from '../../application/ports/login-attempt.repository.port.js';

@Injectable()
export class LoginAttemptRepository implements LoginAttemptRepositoryPort {
  private readonly txHost: PrismaTxHost;

  constructor(txHost: TransactionHost) {
    this.txHost = txHost as PrismaTxHost;
  }

  async lock(email: string): Promise<void> {
    await this.txHost.tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${email}, 0))`;
  }

  async latest(email: string, limit: number): Promise<Date[]> {
    const rows = await this.txHost.tx.loginAttempt.findMany({
      where: { email },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: { createdAt: true },
    });
    return rows.map((row) => row.createdAt);
  }

  async add(email: string, at: Date): Promise<void> {
    await this.txHost.tx.loginAttempt.create({ data: { email, createdAt: at } });
  }

  async clear(email: string): Promise<void> {
    await this.txHost.tx.loginAttempt.deleteMany({ where: { email } });
  }
}

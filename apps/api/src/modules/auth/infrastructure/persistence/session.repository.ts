import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { hashSecretToken, newSecretToken } from '../../../../core/security/secret-token.js';
import type { PrismaTxHost } from '../../../../core/database/prisma-tx.js';
import type { SessionRepositoryPort } from '../../application/ports/session.repository.port.js';

@Injectable()
export class SessionRepository implements SessionRepositoryPort {
  private readonly txHost: PrismaTxHost;

  constructor(txHost: TransactionHost) {
    this.txHost = txHost as PrismaTxHost;
  }

  async create(userId: string, expiresAt: Date): Promise<string> {
    const token = newSecretToken();
    await this.txHost.tx.session.create({
      data: { userId, tokenHash: hashSecretToken(token), expiresAt },
    });
    return token;
  }

  async delete(token: string): Promise<void> {
    await this.txHost.tx.session.deleteMany({ where: { tokenHash: hashSecretToken(token) } });
  }
}

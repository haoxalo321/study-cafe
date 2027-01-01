import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { hashSecretToken, newSecretToken } from '../../../../core/security/secret-token.js';
import type { PrismaTxHost } from '../../../../core/database/prisma-tx.js';
import type { PasswordTokenRepositoryPort } from '../../application/ports/password-token.repository.port.js';
import type { PasswordTokenPurpose } from '../../domain/password-token.js';

@Injectable()
export class PasswordTokenRepository implements PasswordTokenRepositoryPort {
  private readonly txHost: PrismaTxHost;

  constructor(txHost: TransactionHost) {
    this.txHost = txHost as PrismaTxHost;
  }

  async create(data: Parameters<PasswordTokenRepositoryPort['create']>[0]): Promise<string> {
    const token = newSecretToken();
    await this.txHost.tx.passwordToken.create({ data: { ...data, tokenHash: hashSecretToken(token) } });
    return token;
  }

  async ownerOf(token: string, now: Date): Promise<string | null> {
    const row = await this.txHost.tx.passwordToken.findFirst({
      where: { tokenHash: hashSecretToken(token), expiresAt: { gt: now } },
      select: { userId: true },
    });
    return row?.userId ?? null;
  }

  countSince(userId: string, purpose: PasswordTokenPurpose, since: Date): Promise<number> {
    return this.txHost.tx.passwordToken.count({ where: { userId, purpose, createdAt: { gt: since } } });
  }

  async deleteAll(userId: string, purpose?: PasswordTokenPurpose): Promise<void> {
    await this.txHost.tx.passwordToken.deleteMany({ where: { userId, purpose } });
  }
}

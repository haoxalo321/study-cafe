import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { SessionRevokerPort } from '../../common/ports/session-revoker.port.js';
import type { PrismaTxHost } from '../database/prisma-tx.js';
import { hashSecretToken } from '../security/secret-token.js';

@Injectable()
export class SessionRevokerAdapter implements SessionRevokerPort {
  constructor(private readonly txHost: TransactionHost) {}

  async revokeAll(userId: string, exceptToken?: string): Promise<void> {
    await (this.txHost as PrismaTxHost).tx.session.deleteMany({
      where: { userId, tokenHash: exceptToken ? { not: hashSecretToken(exceptToken) } : undefined },
    });
  }
}

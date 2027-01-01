import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { ErrorCode } from '@cafe/shared';
import { ConflictError } from '../../common/errors/domain-error.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaTxHost } from './prisma-tx.js';
import { msg } from '../../common/i18n/msg.js';

export interface KeyedRequest {
  userId: string;
  key: string;
  route: string;
  body: unknown;
}

export class IdempotencyKeyReusedError extends ConflictError {
  constructor() {
    super(ErrorCode.IDEMPOTENCY_KEY_REUSED, msg('common.record.resent'));
  }
}

/** Kho khóa chống tạo trùng. Mọi hàm phải chạy trong transaction của nghiệp vụ. */
@Injectable()
export class IdempotencyKeys {
  constructor(private readonly txHost: TransactionHost) {}

  /**
   * Giữ khóa cho request này. Khóa đang được request khác giữ → câu INSERT chờ request đó xong: xong thành công → trả
   * kết quả của nó, thất bại → request này giữ khóa. Trả null = giữ được khóa, chạy nghiệp vụ.
   */
  async claim({ userId, key, route, body }: KeyedRequest): Promise<{ response: unknown } | null> {
    const requestHash = createHash('sha256')
      .update(JSON.stringify(body ?? null))
      .digest('hex');
    const { count } = await this.tx.idempotencyKey.createMany({
      data: { userId, key, route, requestHash },
      skipDuplicates: true,
    });
    if (count > 0) return null;
    const used = await this.tx.idempotencyKey.findFirst({ where: { userId, key } });
    // Vừa bị dọn vì quá hạn, giữa 2 câu SQL.
    if (!used) return this.claim({ userId, key, route, body });
    if (used.route !== route || used.requestHash !== requestHash) throw new IdempotencyKeyReusedError();
    return { response: used.response ?? undefined };
  }

  async complete({ userId, key }: KeyedRequest, response: unknown): Promise<void> {
    await this.tx.idempotencyKey.update({
      where: { userId_key: { userId, key } },
      data: { response: (response as Prisma.InputJsonValue | undefined) ?? Prisma.DbNull },
    });
  }

  private get tx() {
    return (this.txHost as PrismaTxHost).tx;
  }
}

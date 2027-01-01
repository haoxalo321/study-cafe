import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type ClockPort } from '../../../common/ports/clock.port.js';
import type { PasswordLink } from '../../emails/index.js';
import {
  hourBefore,
  MAX_RESETS_PER_HOUR,
  PasswordTokenPurpose,
  tokenExpiry,
} from '../domain/password-token.js';
import {
  PASSWORD_TOKEN_REPOSITORY,
  type PasswordTokenRepositoryPort,
} from './ports/password-token.repository.port.js';

/** Tạo liên kết đặt mật khẩu. Gọi trong transaction đã khóa dòng tài khoản. */
@Injectable()
export class PasswordLinks {
  constructor(
    @Inject(PASSWORD_TOKEN_REPOSITORY) private readonly tokens: PasswordTokenRepositoryPort,
    @Inject(CLOCK) private readonly clock: ClockPort,
  ) {}

  /** Liên kết mời cũ hết tác dụng (spec 01 BR-3). */
  async invite(userId: string): Promise<PasswordLink> {
    await this.tokens.deleteAll(userId, PasswordTokenPurpose.INVITATION);
    return this.create(userId, PasswordTokenPurpose.INVITATION);
  }

  /** null = đã đủ số thư trong một giờ (spec 01 BR-5). */
  async reset(userId: string): Promise<PasswordLink | null> {
    const since = hourBefore(this.clock.now());
    const recent = await this.tokens.countSince(userId, PasswordTokenPurpose.RESET, since);
    return recent < MAX_RESETS_PER_HOUR ? this.create(userId, PasswordTokenPurpose.RESET) : null;
  }

  private async create(userId: string, purpose: PasswordTokenPurpose): Promise<PasswordLink> {
    const createdAt = this.clock.now();
    const expiresAt = tokenExpiry(purpose, createdAt);
    const token = await this.tokens.create({ userId, purpose, createdAt, expiresAt });
    return { token, expiresAt };
  }
}

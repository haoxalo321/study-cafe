import { Inject, Injectable, Optional } from '@nestjs/common';
import argon2 from 'argon2';
import type { PasswordHasherPort } from '../../common/ports/password-hasher.port.js';
import { ENV, type Env } from '../../config/env.js';
import {
  hashPassword,
  isOutdatedHash,
  PASSWORD_HASH_OPTIONS,
  type PasswordHashOptions,
} from './password-hash.js';
import { HashPriority, PasswordHashQueue } from './password-hash-queue.js';

/** Quá chừng này chưa tới lượt → 503, để người dùng thử lại thay vì chờ mãi. */
const MAX_WAIT_MS = 10_000;

@Injectable()
export class Argon2PasswordHasher implements PasswordHasherPort {
  private readonly queue: PasswordHashQueue;

  constructor(
    @Inject(ENV) env: Pick<Env, 'PASSWORD_HASH_CONCURRENCY'>,
    /** Chỉ test đặt (hash nhẹ cho nhanh); Nest không có provider này nên dùng mặc định. */
    @Optional() private readonly options: PasswordHashOptions = PASSWORD_HASH_OPTIONS,
  ) {
    this.queue = new PasswordHashQueue(env.PASSWORD_HASH_CONCURRENCY, MAX_WAIT_MS);
  }

  hash(plain: string): Promise<string> {
    return this.queue.run(HashPriority.INTERACTIVE, () => hashPassword(plain, this.options));
  }

  hashMany(plains: readonly string[]): Promise<string[]> {
    return Promise.all(
      plains.map((plain) => this.queue.run(HashPriority.BULK, () => hashPassword(plain, this.options))),
    );
  }

  verify(hash: string, plain: string): Promise<boolean> {
    // Hash hỏng / không đúng định dạng → coi như sai mật khẩu, không để lộ lỗi nội bộ. Lỗi "đang bận" thì vẫn ném ra.
    return this.queue.run(HashPriority.INTERACTIVE, () => argon2.verify(hash, plain).catch(() => false));
  }

  isOutdated(hash: string): boolean {
    return isOutdatedHash(hash, this.options);
  }
}

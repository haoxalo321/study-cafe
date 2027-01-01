import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type ClockPort } from '../../../common/ports/clock.port.js';
import { TRANSACTION, type TransactionPort } from '../../../common/ports/transaction.port.js';
import { TooManyLoginAttemptsError } from '../domain/auth.errors.js';
import { MAX_ATTEMPTS, minutesToWait } from '../domain/login-limit.js';
import {
  LOGIN_ATTEMPT_REPOSITORY,
  type LoginAttemptRepositoryPort,
} from './ports/login-attempt.repository.port.js';

/** Giới hạn số lần nhập sai mật khẩu theo email: lúc đăng nhập và lúc đổi mật khẩu (spec 01 BR-9). */
@Injectable()
export class LoginLimiter {
  constructor(
    @Inject(LOGIN_ATTEMPT_REPOSITORY) private readonly attempts: LoginAttemptRepositoryPort,
    @Inject(TRANSACTION) private readonly tx: TransactionPort,
    @Inject(CLOCK) private readonly clock: ClockPort,
  ) {}

  /** Ghi trước khi kiểm mật khẩu: nhiều lần thử cùng lúc không vượt được giới hạn. Nhập đúng thì gọi `clear`. */
  count(email: string): Promise<void> {
    return this.tx.run(async () => {
      const now = this.clock.now();
      await this.attempts.lock(email);
      const wait = minutesToWait(await this.attempts.latest(email, MAX_ATTEMPTS), now);
      if (wait > 0) throw new TooManyLoginAttemptsError(wait);
      await this.attempts.add(email, now);
    });
  }

  clear(email: string): Promise<void> {
    return this.attempts.clear(email);
  }
}

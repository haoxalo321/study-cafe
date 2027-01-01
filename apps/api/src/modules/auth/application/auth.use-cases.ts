import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  type CurrentUser,
  ErrorCode,
  type Locale,
  LoginFailureReason,
  type LoginInput,
  SecurityEventType,
  type UpdateLocaleInput,
} from '@cafe/shared';
import type { Actor } from '../../../common/access/actor.js';
import { UnauthenticatedError } from '../../../common/errors/domain-error.js';
import { msg } from '../../../common/i18n/msg.js';
import { CLOCK, type ClockPort } from '../../../common/ports/clock.port.js';
import { PASSWORD_HASHER, type PasswordHasherPort } from '../../../common/ports/password-hasher.port.js';
import { SECURITY_LOG, type SecurityLogPort } from '../../../common/ports/security-log.port.js';
import { TRANSACTION, type TransactionPort } from '../../../common/ports/transaction.port.js';
import { type Account, AccountsFacade } from '../../accounts/index.js';
import { InvalidCredentialsError } from '../domain/auth.errors.js';
import { sessionExpiry } from '../domain/session.js';
import { toCurrentUser } from './current-user.mapper.js';
import { LoginLimiter } from './login-limiter.js';
import { SESSION_REPOSITORY, type SessionRepositoryPort } from './ports/session.repository.port.js';

export interface IssuedSession {
  user: CurrentUser;
  token: string;
  expiresAt: Date;
}

@Injectable()
export class LoginCommand {
  private readonly logger = new Logger(LoginCommand.name);
  /** Vẫn kiểm mật khẩu khi email không có tài khoản → thời gian trả lời như nhau, không dò được email. */
  private dummyHash?: Promise<string>;

  constructor(
    private readonly accounts: AccountsFacade,
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepositoryPort,
    private readonly limiter: LoginLimiter,
    @Inject(SECURITY_LOG) private readonly log: SecurityLogPort,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasherPort,
    @Inject(TRANSACTION) private readonly tx: TransactionPort,
    @Inject(CLOCK) private readonly clock: ClockPort,
  ) {}

  /**
   * `oldToken`: phiên đang có trên trình duyệt này, được thay bằng phiên mới. `chosenLocale`: ngôn ngữ vừa chọn trên
   * trình duyệt, tài khoản chưa chọn lần nào thì nhận luôn.
   */
  async execute(
    { email, password }: LoginInput,
    { oldToken, chosenLocale }: { oldToken?: string; chosenLocale?: Locale | null } = {},
  ): Promise<IssuedSession> {
    await this.limiter.count(email);

    const account = await this.accounts.findForAuthentication(email);
    const hash = account?.passwordHash ?? (await this.getDummyHash());
    const passwordOk = await this.hasher.verify(hash, password);
    if (!account?.passwordHash || !passwordOk || !account.canSignIn()) {
      await this.log.recordRejected({
        type: SecurityEventType.LOGIN_FAILED,
        ...failureOf(account, passwordOk),
      });
      throw new InvalidCredentialsError();
    }
    const locale = account.locale ?? chosenLocale ?? null;

    const expiresAt = sessionExpiry(this.clock.now());
    const token = await this.tx.run(async () => {
      await this.limiter.clear(email);
      if (oldToken) await this.sessions.delete(oldToken);
      if (locale && !account.locale) await this.accounts.saveLocale(account.id, locale);
      await this.log.record({ type: SecurityEventType.LOGIN_SUCCEEDED, userId: account.id });
      return this.sessions.create(account.id, expiresAt);
    });
    if (this.hasher.isOutdated(hash)) await this.upgradeHash(account.id, hash, password);
    return { user: { ...toCurrentUser(account), locale }, token, expiresAt };
  }

  /** Hash tạo bằng cấu hình cũ thì băm lại. Lỗi ở đây không được làm hỏng lần đăng nhập đã thành công. */
  private async upgradeHash(id: string, hash: string, password: string): Promise<void> {
    try {
      await this.accounts.replacePasswordHash(id, hash, await this.hasher.hash(password));
    } catch (error) {
      this.logger.warn(
        `Chưa băm lại được mật khẩu cũ: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private getDummyHash(): Promise<string> {
    return (this.dummyHash ??= this.hasher.hash('no-account'));
  }
}

function failureOf(account: Account | null, passwordOk: boolean) {
  if (!account?.passwordHash)
    return { userId: account?.id ?? null, reason: LoginFailureReason.UNKNOWN_EMAIL };
  return {
    userId: account.id,
    reason: passwordOk ? LoginFailureReason.ACCOUNT_LOCKED : LoginFailureReason.WRONG_PASSWORD,
  };
}

/** Ngôn ngữ của tài khoản mình, đi theo sang thiết bị khác. */
@Injectable()
export class UpdateLocaleCommand {
  constructor(private readonly accounts: AccountsFacade) {}

  execute({ locale }: UpdateLocaleInput, actor: Actor): Promise<void> {
    return this.accounts.saveLocale(actor.id, locale);
  }
}

/** Đăng xuất: xóa phiên. Mã không hợp lệ → bỏ qua, gọi lại nhiều lần không sao. */
@Injectable()
export class LogoutCommand {
  constructor(@Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepositoryPort) {}

  async execute(token: string | undefined): Promise<void> {
    if (token) await this.sessions.delete(token);
  }
}

@Injectable()
export class AuthQueries {
  constructor(private readonly accounts: AccountsFacade) {}

  async currentUser(actor: Actor): Promise<CurrentUser> {
    const account = await this.accounts.findById(actor.id);
    if (!account) throw new UnauthenticatedError(ErrorCode.AUTH_UNAUTHENTICATED, msg('common.auth.session'));
    return toCurrentUser(account);
  }
}

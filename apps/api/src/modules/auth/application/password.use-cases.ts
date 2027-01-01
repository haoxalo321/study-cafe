import { Inject, Injectable } from '@nestjs/common';
import {
  type ChangePasswordInput,
  type ForgotPasswordInput,
  type Locale,
  SecurityEventType,
  type SetPasswordInput,
  type SetPasswordTarget,
} from '@cafe/shared';
import type { Actor } from '../../../common/access/actor.js';
import { ACTING_USER, type ActingUserPort } from '../../../common/ports/acting-user.port.js';
import { AFTER_RESPONSE, type AfterResponsePort } from '../../../common/ports/after-response.port.js';
import { CLOCK, type ClockPort } from '../../../common/ports/clock.port.js';
import { PASSWORD_HASHER, type PasswordHasherPort } from '../../../common/ports/password-hasher.port.js';
import { SECURITY_LOG, type SecurityLogPort } from '../../../common/ports/security-log.port.js';
import { SESSION_REVOKER, type SessionRevokerPort } from '../../../common/ports/session-revoker.port.js';
import { TRANSACTION, type TransactionPort } from '../../../common/ports/transaction.port.js';
import { type Account, AccountsFacade } from '../../accounts/index.js';
import { EmailsFacade } from '../../emails/index.js';
import { PasswordLinkInvalidError, WrongPasswordError } from '../domain/auth.errors.js';
import { LoginLimiter } from './login-limiter.js';

/** Thư báo mật khẩu vừa đổi (spec 01 BR-8). */
@Injectable()
export class PasswordNotices {
  constructor(
    private readonly emails: EmailsFacade,
    @Inject(AFTER_RESPONSE) private readonly after: AfterResponsePort,
    @Inject(CLOCK) private readonly clock: ClockPort,
  ) {}

  changed(account: Account): void {
    const at = this.clock.now();
    // check-allow i18n-text: chỉ ghi log
    this.after.run('Chưa báo được việc đổi mật khẩu', () => this.emails.passwordChanged(account, at));
  }
}

/** Quên mật khẩu, không cần đăng nhập (spec 01 BR-5, BR-6). */
@Injectable()
export class ForgotPasswordCommand {
  constructor(
    private readonly accounts: AccountsFacade,
    private readonly emails: EmailsFacade,
    @Inject(AFTER_RESPONSE) private readonly after: AfterResponsePort,
  ) {}

  /**
   * Trả lời ngay rồi mới tìm tài khoản và gửi thư: câu trả lời và thời gian như nhau với mọi email. `locale`: ngôn ngữ
   * của trang đang mở, dùng khi tài khoản chưa chọn lần nào.
   */
  execute({ email }: ForgotPasswordInput, locale: Locale): void {
    // check-allow i18n-text: chỉ ghi log
    this.after.run('Chưa xử lý được yêu cầu quên mật khẩu', async () => {
      const reset = await this.accounts.createResetLink(email);
      if (!reset) return;
      const { account, link } = reset;
      const { id, fullName } = account;
      await this.emails.passwordReset({ id, email, fullName, locale: account.locale ?? locale }, link);
    });
  }
}

/** Đặt mật khẩu bằng liên kết trong thư, không cần đăng nhập (spec 01 BR-2, BR-5). */
@Injectable()
export class SetPasswordCommand {
  constructor(
    private readonly accounts: AccountsFacade,
    private readonly notices: PasswordNotices,
    private readonly limiter: LoginLimiter,
    @Inject(SECURITY_LOG) private readonly log: SecurityLogPort,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasherPort,
    @Inject(ACTING_USER) private readonly actingUser: ActingUserPort,
    @Inject(SESSION_REVOKER) private readonly sessions: SessionRevokerPort,
    @Inject(TRANSACTION) private readonly tx: TransactionPort,
  ) {}

  /** Mở trang chưa tính là dùng liên kết: nhiều hộp thư tự mở liên kết trước người nhận. */
  async check(token: string): Promise<SetPasswordTarget> {
    const { email, fullName } = await this.accountOf(token);
    return { email, fullName };
  }

  /** Kiểm liên kết trước khi băm: liên kết sai không làm máy chủ tốn CPU. */
  async execute({ token, newPassword }: SetPasswordInput): Promise<void> {
    const account = await this.accountOf(token);
    const hash = await this.hasher.hash(newPassword);
    this.actingUser.actAs(account.id);
    await this.tx.run(async () => {
      if (!(await this.accounts.setPasswordByLink(token, account.id, hash)))
        throw new PasswordLinkInvalidError();
      await this.sessions.revokeAll(account.id);
      await this.limiter.clear(account.email);
      await this.log.record({ type: SecurityEventType.PASSWORD_SET_BY_LINK, userId: account.id });
    });
    // Lần đặt đầu tiên thì không báo.
    if (account.passwordHash) this.notices.changed(account);
  }

  private async accountOf(token: string): Promise<Account> {
    const account = await this.accounts.findByPasswordLink(token);
    if (!account) throw new PasswordLinkInvalidError();
    return account;
  }
}

/** Đổi mật khẩu của chính mình. Các phiên khác bị đăng xuất, phiên đang dùng được giữ (spec 01 BR-8). */
@Injectable()
export class ChangePasswordCommand {
  constructor(
    private readonly accounts: AccountsFacade,
    private readonly notices: PasswordNotices,
    private readonly limiter: LoginLimiter,
    @Inject(SECURITY_LOG) private readonly log: SecurityLogPort,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasherPort,
    @Inject(SESSION_REVOKER) private readonly sessions: SessionRevokerPort,
    @Inject(TRANSACTION) private readonly tx: TransactionPort,
  ) {}

  async execute(
    { currentPassword, newPassword }: ChangePasswordInput,
    actor: Actor,
    currentToken: string | undefined,
  ): Promise<void> {
    const account = await this.accounts.findById(actor.id);
    if (!account?.passwordHash) throw new WrongPasswordError();
    const { passwordHash } = account;
    await this.limiter.count(account.email);
    if (!(await this.hasher.verify(passwordHash, currentPassword))) {
      await this.log.recordRejected({ type: SecurityEventType.PASSWORD_CHANGE_FAILED, userId: account.id });
      throw new WrongPasswordError();
    }

    const newHash = await this.hasher.hash(newPassword);
    await this.tx.run(async () => {
      if (!(await this.accounts.changePassword(account.id, passwordHash, newHash)))
        throw new WrongPasswordError();
      await this.sessions.revokeAll(account.id, currentToken);
      await this.limiter.clear(account.email);
      await this.log.record({ type: SecurityEventType.PASSWORD_CHANGED, userId: account.id });
    });
    this.notices.changed(account);
  }
}

import { Inject, Injectable } from '@nestjs/common';
import type { Locale } from '@cafe/shared';
import { CLOCK, type ClockPort } from '../../../common/ports/clock.port.js';
import { TRANSACTION, type TransactionPort } from '../../../common/ports/transaction.port.js';
import type { PasswordLink } from '../../emails/index.js';
import type { Account } from '../domain/account.js';
import { PasswordLinks } from './password-links.js';
import { ACCOUNT_REPOSITORY, type AccountRepositoryPort } from './ports/account.repository.port.js';
import {
  PASSWORD_TOKEN_REPOSITORY,
  type PasswordTokenRepositoryPort,
} from './ports/password-token.repository.port.js';

/** Cho module khác: tìm tài khoản để đăng nhập, đặt mật khẩu. */
@Injectable()
export class AccountsFacade {
  constructor(
    @Inject(ACCOUNT_REPOSITORY) private readonly accounts: AccountRepositoryPort,
    @Inject(PASSWORD_TOKEN_REPOSITORY) private readonly tokens: PasswordTokenRepositoryPort,
    private readonly links: PasswordLinks,
    @Inject(TRANSACTION) private readonly tx: TransactionPort,
    @Inject(CLOCK) private readonly clock: ClockPort,
  ) {}

  findForAuthentication(email: string): Promise<Account | null> {
    return this.accounts.findByEmail(email);
  }

  findById(id: string): Promise<Account | null> {
    return this.accounts.findById(id);
  }

  /** false = mật khẩu không còn là `from`. */
  replacePasswordHash(id: string, from: string, to: string): Promise<boolean> {
    return this.accounts.replacePasswordHash(id, from, to);
  }

  saveLocale(id: string, locale: Locale): Promise<void> {
    return this.accounts.saveLocale(id, locale);
  }

  /** null = không có tài khoản, tài khoản bị khóa hoặc đã xin quá nhiều lần. */
  async createResetLink(email: string): Promise<{ account: Account; link: PasswordLink } | null> {
    const found = await this.accounts.findByEmail(email);
    if (!found) return null;
    return this.tx.run(async () => {
      const account = await this.accounts.findForUpdate(found.id);
      const link = account?.canSetPassword() ? await this.links.reset(account.id) : null;
      return account && link ? { account, link } : null;
    });
  }

  /** Chủ của liên kết còn dùng được. */
  async findByPasswordLink(token: string): Promise<Account | null> {
    const id = await this.tokens.ownerOf(token, this.clock.now());
    const account = id ? await this.accounts.findById(id) : null;
    return account?.canSetPassword() ? account : null;
  }

  /**
   * Đặt mật khẩu rồi hủy mọi liên kết của tài khoản. Gọi trong transaction. Kiểm lại liên kết sau khi khóa dòng: hai
   * yêu cầu cùng dùng một liên kết thì chỉ một yêu cầu thành công. false = liên kết không còn dùng được.
   */
  async setPasswordByLink(token: string, accountId: string, passwordHash: string): Promise<boolean> {
    const account = await this.accounts.findForUpdate(accountId);
    const owner = await this.tokens.ownerOf(token, this.clock.now());
    if (!account?.canSetPassword() || owner !== accountId) return false;
    account.setPassword(passwordHash);
    await this.accounts.save(account);
    await this.tokens.deleteAll(accountId);
    return true;
  }

  /** Người dùng tự đổi: liên kết lấy lại mật khẩu còn trong hộp thư cũng hết tác dụng. Gọi trong transaction. */
  async changePassword(id: string, from: string, to: string): Promise<boolean> {
    if (!(await this.accounts.replacePasswordHash(id, from, to))) return false;
    await this.tokens.deleteAll(id);
    return true;
  }
}

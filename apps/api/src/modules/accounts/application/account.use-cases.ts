import { Inject, Injectable } from '@nestjs/common';
import {
  type CreateAccountInput,
  EmailKind,
  type EmailResendResult,
  type InvitationResult,
  type UpdateAccountInput,
} from '@cafe/shared';
import type { Actor } from '../../../common/access/actor.js';
import {
  RECORD_VERSION,
  type RecordVersionPort,
  type SeenVersion,
  VersionedRecord,
} from '../../../common/ports/record-version.port.js';
import { SESSION_REVOKER, type SessionRevokerPort } from '../../../common/ports/session-revoker.port.js';
import { TRANSACTION, type TransactionPort } from '../../../common/ports/transaction.port.js';
import { EmailNotResendableError, EmailsFacade } from '../../emails/index.js';
import {
  AccountLockedError,
  AccountNotFoundError,
  AccountNotInvitedError,
  LastOwnerError,
  ResetLimitError,
} from '../domain/account.errors.js';
import type { Account } from '../domain/account.js';
import { PasswordLinks } from './password-links.js';
import { ACCOUNT_REPOSITORY, type AccountRepositoryPort } from './ports/account.repository.port.js';

/** Chủ quán quản lý tài khoản (spec 01). */
@Injectable()
export class AccountCommands {
  constructor(
    @Inject(ACCOUNT_REPOSITORY) private readonly accounts: AccountRepositoryPort,
    private readonly links: PasswordLinks,
    private readonly emails: EmailsFacade,
    @Inject(SESSION_REVOKER) private readonly sessions: SessionRevokerPort,
    @Inject(RECORD_VERSION) private readonly versions: RecordVersionPort,
    @Inject(TRANSACTION) private readonly tx: TransactionPort,
  ) {}

  /** Gửi thư sau khi lưu: gửi không được thì tài khoản vẫn được tạo, chủ quán gửi lại sau (BR-4). */
  create(input: CreateAccountInput): Promise<InvitationResult> {
    return this.invite(() => this.accounts.add(input));
  }

  resendInvitation(id: string): Promise<InvitationResult> {
    return this.invite(async () => {
      const account = await this.forUpdate(id);
      if (!account.isInvited()) throw new AccountNotInvitedError();
      return account;
    });
  }

  /** Gửi email mới cùng loại với một dòng trong nhật ký email (spec 05). */
  async resendEmail(logId: string): Promise<EmailResendResult> {
    const { userId, kind } = await this.emails.resendTarget(logId);
    switch (kind) {
      case EmailKind.INVITATION:
        return { sent: (await this.resendInvitation(userId)).invitationSent };
      case EmailKind.PASSWORD_RESET:
        return { sent: await this.sendReset(userId) };
      case EmailKind.PASSWORD_CHANGED:
        throw new EmailNotResendableError();
    }
  }

  async update(id: string, patch: UpdateAccountInput, actor: Actor, seen: SeenVersion): Promise<void> {
    await this.keepingAnOwner(async () => {
      const account = await this.versions.open(VersionedRecord.ACCOUNT, id, seen, () => this.forUpdate(id));
      account.update(patch, actor.id);
      await this.accounts.save(account);
    });
  }

  /** Xóa luôn phiên: mở khóa sau này thì người đó phải đăng nhập lại (BR-11). */
  async lock(id: string, actor: Actor): Promise<void> {
    await this.keepingAnOwner(async () => {
      const account = await this.forUpdate(id);
      account.lock(actor.id);
      await this.accounts.save(account);
      await this.sessions.revokeAll(id);
    });
  }

  async unlock(id: string): Promise<void> {
    await this.tx.run(async () => {
      const account = await this.forUpdate(id);
      account.unlock();
      await this.accounts.save(account);
    });
  }

  private async sendReset(id: string): Promise<boolean> {
    const { account, link } = await this.tx.run(async () => {
      const opened = await this.forUpdate(id);
      if (!opened.canSetPassword()) throw new AccountLockedError();
      const created = await this.links.reset(id);
      if (!created) throw new ResetLimitError();
      return { account: opened, link: created };
    });
    return this.emails.passwordReset(account, link);
  }

  private async invite(open: () => Promise<Account>): Promise<InvitationResult> {
    const { account, link } = await this.tx.run(async () => {
      const opened = await open();
      return { account: opened, link: await this.links.invite(opened.id) };
    });
    return { invitationSent: await this.emails.invitation(account, link) };
  }

  /** Đếm sau khi ghi, trong cùng transaction: hai chủ quán khóa nhau cùng lúc thì người sau bị từ chối (BR-13). */
  private async keepingAnOwner(change: () => Promise<void>): Promise<void> {
    await this.tx.run(async () => {
      await this.accounts.lockOwnerChanges();
      await change();
      if ((await this.accounts.countActiveOwners()) === 0) throw new LastOwnerError();
    });
  }

  private async forUpdate(id: string): Promise<Account> {
    const account = await this.accounts.findForUpdate(id);
    if (!account) throw new AccountNotFoundError();
    return account;
  }
}

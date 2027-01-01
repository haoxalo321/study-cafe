import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { AccountStatus, type CreateAccountInput, isLocale, type Locale, Role } from '@cafe/shared';
import { translateUnique } from '../../../../core/database/prisma-errors.js';
import type { PrismaTxHost } from '../../../../core/database/prisma-tx.js';
import type { AccountRepositoryPort } from '../../application/ports/account.repository.port.js';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { EmailTakenError } from '../../domain/account.errors.js';
import { Account } from '../../domain/account.js';

const COLUMNS = {
  id: true,
  fullName: true,
  email: true,
  role: true,
  status: true,
  passwordHash: true,
  locale: true,
} as const;

type Row = Prisma.StaffUserGetPayload<{ select: typeof COLUMNS }>;
const toAccount = ({ locale, ...row }: Row) =>
  new Account({ ...row, locale: isLocale(locale) ? locale : null });

@Injectable()
export class AccountRepository implements AccountRepositoryPort {
  private readonly txHost: PrismaTxHost;

  constructor(txHost: TransactionHost) {
    this.txHost = txHost as PrismaTxHost;
  }

  async findByEmail(email: string): Promise<Account | null> {
    const row = await this.txHost.tx.staffUser.findUnique({ where: { email }, select: COLUMNS });
    return row && toAccount(row);
  }

  async findById(id: string): Promise<Account | null> {
    const row = await this.txHost.tx.staffUser.findUnique({ where: { id }, select: COLUMNS });
    return row && toAccount(row);
  }

  async findForUpdate(id: string): Promise<Account | null> {
    await this.txHost.tx.$queryRaw`SELECT 1 FROM staff_users WHERE id = ${id}::uuid FOR NO KEY UPDATE`;
    return this.findById(id);
  }

  async add(input: CreateAccountInput): Promise<Account> {
    const row = await translateUnique(
      () => this.txHost.tx.staffUser.create({ data: input, select: COLUMNS }),
      () => new EmailTakenError(),
    );
    return toAccount(row);
  }

  async save(account: Account): Promise<void> {
    const { id, fullName, role, status, passwordHash } = account;
    await this.txHost.tx.staffUser.update({
      where: { id },
      data: { fullName, role, status, passwordHash },
    });
  }

  async saveLocale(id: string, locale: Locale): Promise<void> {
    // Không đổi `updated_at`: chủ quán đang mở form sửa người này không bị báo là có người vừa sửa.
    await this.txHost.tx.$executeRaw`UPDATE staff_users SET locale = ${locale} WHERE id = ${id}::uuid`;
  }

  async lockOwnerChanges(): Promise<void> {
    await this.txHost.tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended('staff_users.owner', 0))`;
  }

  countActiveOwners(): Promise<number> {
    return this.txHost.tx.staffUser.count({ where: { role: Role.OWNER, status: AccountStatus.ACTIVE } });
  }

  async replacePasswordHash(id: string, from: string, to: string): Promise<boolean> {
    const { count } = await this.txHost.tx.staffUser.updateMany({
      where: { id, passwordHash: from },
      data: { passwordHash: to },
    });
    return count > 0;
  }
}

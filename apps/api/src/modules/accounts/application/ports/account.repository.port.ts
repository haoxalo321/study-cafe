import type { CreateAccountInput, Locale } from '@cafe/shared';
import type { Account } from '../../domain/account.js';

export const ACCOUNT_REPOSITORY = Symbol('ACCOUNT_REPOSITORY');

export interface AccountRepositoryPort {
  /** `email` đã chuyển chữ thường. */
  findByEmail(email: string): Promise<Account | null>;
  findById(id: string): Promise<Account | null>;
  /** Đọc và khóa dòng đến hết transaction. */
  findForUpdate(id: string): Promise<Account | null>;
  /** Tài khoản mới, chờ đặt mật khẩu. Trùng email → `EmailTakenError`. */
  add(input: CreateAccountInput): Promise<Account>;
  save(account: Account): Promise<void>;
  /** Chỉ ghi khi mật khẩu vẫn là `from`. false = người dùng vừa đổi mật khẩu ở nơi khác. */
  replacePasswordHash(id: string, from: string, to: string): Promise<boolean>;
  saveLocale(id: string, locale: Locale): Promise<void>;
  /** Gọi đầu transaction: các thao tác có thể làm mất chủ quán xếp hàng, không chạy cùng lúc (spec 01 BR-13). */
  lockOwnerChanges(): Promise<void>;
  countActiveOwners(): Promise<number>;
}

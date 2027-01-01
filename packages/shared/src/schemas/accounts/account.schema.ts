import { z } from 'zod';
import { ACCOUNT_STATUSES, type AccountStatus } from '../../enums/account-status.enum.js';
import { ROLES, type Role } from '../../enums/role.enum.js';
import { type Versioned } from '../../constants/record-version.js';
import { type ListCounts } from '../common/list-counts.js';
import { emailSchema, nameSchema, pageQuerySchema, sortQuery } from '../common/primitives.js';

export const AccountSortField = { FULL_NAME: 'fullName', CREATED_AT: 'createdAt' } as const;
export type AccountSortField = (typeof AccountSortField)[keyof typeof AccountSortField];

const accountFilters = { role: z.enum(ROLES).optional() };

export const listAccountsQuerySchema = pageQuerySchema.extend({
  ...accountFilters,
  status: z.enum(ACCOUNT_STATUSES).optional(),
  sort: sortQuery(AccountSortField),
});
export type ListAccountsQuery = z.infer<typeof listAccountsQuerySchema>;

/** Số ở các thẻ trạng thái, theo cùng ô tìm và bộ lọc vai trò của danh sách. */
export const countAccountsQuerySchema = pageQuerySchema.pick({ search: true }).extend(accountFilters);
export type CountAccountsQuery = z.infer<typeof countAccountsQuerySchema>;
export type AccountCounts = ListCounts<AccountStatus>;

export interface AccountListItem extends Versioned {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  status: AccountStatus;
  createdAt: string;
  /** Thư mời gần nhất đã gửi được chưa. null = đã qua bước mời (spec 01 BR-4). */
  invitationSent: boolean | null;
}

export const createAccountSchema = z.object({
  fullName: nameSchema,
  email: emailSchema,
  role: z.enum(ROLES),
});
export type CreateAccountInput = z.infer<typeof createAccountSchema>;

export const updateAccountSchema = createAccountSchema.pick({ fullName: true, role: true }).partial();
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;

/** Kết quả thêm tài khoản hoặc gửi lại lời mời. Gửi email lỗi thì tài khoản vẫn được tạo (spec 01 BR-4). */
export interface InvitationResult {
  invitationSent: boolean;
}

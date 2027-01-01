/** Trạng thái tài khoản (spec 01 BR-1). */
export const AccountStatus = {
  /** Đã được mời, chưa đặt mật khẩu. */
  INVITED: 'INVITED',
  ACTIVE: 'ACTIVE',
  LOCKED: 'LOCKED',
} as const;

export type AccountStatus = (typeof AccountStatus)[keyof typeof AccountStatus];

export const ACCOUNT_STATUSES = Object.values(AccountStatus);

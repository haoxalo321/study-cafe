/** Quyền mà API kiểm (spec 01 §2). Máy chủ kiểm quyền, không so tên vai trò ở từng chỗ (ADR-007). */
export const Permission = {
  ACCOUNT_VIEW: 'ACCOUNT_VIEW',
  ACCOUNT_CREATE: 'ACCOUNT_CREATE',
  ACCOUNT_UPDATE: 'ACCOUNT_UPDATE',
  ACCOUNT_LOCK: 'ACCOUNT_LOCK',
  /** Xem nhật ký thay đổi và nhật ký bảo mật. */
  LOG_VIEW: 'LOG_VIEW',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

export const PERMISSIONS = Object.values(Permission);

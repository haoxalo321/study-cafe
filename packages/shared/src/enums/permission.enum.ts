/** Quyền mà API kiểm (spec 01 §2). Máy chủ kiểm quyền, không so tên vai trò ở từng chỗ (ADR-007). */
export const Permission = {
  ACCOUNT_VIEW: 'ACCOUNT_VIEW',
  ACCOUNT_CREATE: 'ACCOUNT_CREATE',
  ACCOUNT_UPDATE: 'ACCOUNT_UPDATE',
  ACCOUNT_LOCK: 'ACCOUNT_LOCK',
  /** Xem nhật ký thay đổi, nhật ký bảo mật và nhật ký email. */
  LOG_VIEW: 'LOG_VIEW',
  PRICE_VIEW: 'PRICE_VIEW',
  /** Thêm, sửa, ngừng bán combo giờ và đồ bán thêm. */
  PRICE_UPDATE: 'PRICE_UPDATE',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

export const PERMISSIONS = Object.values(Permission);

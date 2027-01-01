/** Sự kiện trong nhật ký bảo mật (spec 04). Khóa tài khoản, đổi vai trò: xem ở nhật ký thay đổi. */
export const SecurityEventType = {
  LOGIN_SUCCEEDED: 'LOGIN_SUCCEEDED',
  LOGIN_FAILED: 'LOGIN_FAILED',
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
  /** Tự đổi mật khẩu nhưng nhập sai mật khẩu hiện tại. */
  PASSWORD_CHANGE_FAILED: 'PASSWORD_CHANGE_FAILED',
  PASSWORD_SET_BY_LINK: 'PASSWORD_SET_BY_LINK',
} as const;
export type SecurityEventType = (typeof SecurityEventType)[keyof typeof SecurityEventType];
export const SECURITY_EVENT_TYPES = Object.values(SecurityEventType);

/** Vì sao đăng nhập bị từ chối. Người đăng nhập không được biết (spec 01 BR-10). */
export const LoginFailureReason = {
  WRONG_PASSWORD: 'WRONG_PASSWORD',
  /** Đúng mật khẩu nhưng tài khoản đang bị khóa. */
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  /** Email không có tài khoản, hoặc tài khoản chưa đặt mật khẩu. */
  UNKNOWN_EMAIL: 'UNKNOWN_EMAIL',
} as const;
export type LoginFailureReason = (typeof LoginFailureReason)[keyof typeof LoginFailureReason];

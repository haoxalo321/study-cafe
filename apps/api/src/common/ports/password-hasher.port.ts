export const PASSWORD_HASHER = Symbol('PASSWORD_HASHER');

/** Mọi việc băm trong một tiến trình xếp chung một hàng; chờ quá lâu → `ServiceBusyError`. */
export interface PasswordHasherPort {
  hash(plain: string): Promise<string>;
  /** Băm hàng loạt (nhập Excel): nhường lượt cho người đang đăng nhập, không bị giới hạn thời gian chờ. */
  hashMany(plains: readonly string[]): Promise<string[]>;
  verify(hash: string, plain: string): Promise<boolean>;
  /** Hash tạo bằng cấu hình khác cấu hình hiện tại → nên băm lại khi có mật khẩu gốc (lúc đăng nhập đúng). */
  isOutdated(hash: string): boolean;
}

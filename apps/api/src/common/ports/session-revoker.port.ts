export const SESSION_REVOKER = Symbol('SESSION_REVOKER');

/** Kết thúc phiên của một tài khoản: khi khóa, khi đổi mật khẩu (spec 01 BR-8, BR-11). */
export interface SessionRevokerPort {
  /** `exceptToken`: giữ lại phiên đang thao tác. */
  revokeAll(userId: string, exceptToken?: string): Promise<void>;
}

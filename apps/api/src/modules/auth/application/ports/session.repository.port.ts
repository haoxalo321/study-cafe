export const SESSION_REPOSITORY = Symbol('SESSION_REPOSITORY');

/** Phiên đăng nhập. Mã phiên chỉ trả ra một lần lúc tạo, database giữ bản băm (ADR-004). */
export interface SessionRepositoryPort {
  /** Trả mã phiên để đặt vào cookie. */
  create(userId: string, expiresAt: Date): Promise<string>;
  /** Mã không có phiên nào thì bỏ qua. */
  delete(token: string): Promise<void>;
}

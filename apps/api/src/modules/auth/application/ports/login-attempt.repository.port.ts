export const LOGIN_ATTEMPT_REPOSITORY = Symbol('LOGIN_ATTEMPT_REPOSITORY');

/** Lần đăng nhập chưa thành công theo email, kể cả email không có tài khoản (spec 01 BR-9). */
export interface LoginAttemptRepositoryPort {
  /** Gọi trong transaction: các lần thử cùng email xếp hàng, không lần nào lọt qua giới hạn vì chạy cùng lúc. */
  lock(email: string): Promise<void>;
  /** Mới nhất đứng trước. */
  latest(email: string, limit: number): Promise<Date[]>;
  add(email: string, at: Date): Promise<void>;
  clear(email: string): Promise<void>;
}

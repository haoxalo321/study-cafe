import type { PasswordTokenPurpose } from '../../domain/password-token.js';

export const PASSWORD_TOKEN_REPOSITORY = Symbol('PASSWORD_TOKEN_REPOSITORY');

/** Mã trong liên kết đặt mật khẩu. Mã chỉ trả ra một lần lúc tạo, database giữ bản băm (ADR-007). */
export interface PasswordTokenRepositoryPort {
  create(token: {
    userId: string;
    purpose: PasswordTokenPurpose;
    createdAt: Date;
    expiresAt: Date;
  }): Promise<string>;
  /** Chủ của mã còn hạn. */
  ownerOf(token: string, now: Date): Promise<string | null>;
  countSince(userId: string, purpose: PasswordTokenPurpose, since: Date): Promise<number>;
  /** Bỏ trống `purpose` = mọi mã của tài khoản. */
  deleteAll(userId: string, purpose?: PasswordTokenPurpose): Promise<void>;
}

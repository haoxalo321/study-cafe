export const ACTING_USER = Symbol('ACTING_USER');

/**
 * Người thao tác khi yêu cầu không có phiên đăng nhập nhưng biết là ai (liên kết trong email). Gọi trước khi ghi, để nhật
 * ký thay đổi ghi đúng người. Yêu cầu có phiên thì tự biết.
 */
export interface ActingUserPort {
  actAs(userId: string): void;
}

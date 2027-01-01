export const AFTER_RESPONSE = Symbol('AFTER_RESPONSE');

/**
 * Việc chạy sau khi đã trả lời, cho email mà người gọi không cần biết kết quả. Ở trang quên mật khẩu, nhờ vậy thời gian
 * trả lời không cho biết email có tài khoản hay không (spec 01 BR-6).
 */
export interface AfterResponsePort {
  /** `name`: ghi vào log khi lỗi, không kèm email. */
  run(name: string, work: () => Promise<unknown>): void;
}

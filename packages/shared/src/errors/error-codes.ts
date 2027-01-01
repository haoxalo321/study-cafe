/** Toàn bộ mã lỗi nghiệp vụ trả về trong `error.code`. Gom theo domain. */
export const ErrorCode = {
  // Chung
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  /** Người khác vừa sửa bản ghi đang mở (409): tải bản mới rồi nhập lại. */
  STALE_VERSION: 'STALE_VERSION',
  /** Khóa chống tạo trùng đã dùng cho nội dung khác (409). */
  IDEMPOTENCY_KEY_REUSED: 'IDEMPOTENCY_KEY_REUSED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  /** Database bận, hết giờ hoặc không nối được (503): thử lại được. */
  SERVICE_BUSY: 'SERVICE_BUSY',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  /** Yêu cầu thay đổi dữ liệu do web khác gửi. */
  CROSS_SITE_REQUEST: 'CROSS_SITE_REQUEST',

  /** Tệp không còn trong kho (404). */
  FILE_NOT_FOUND: 'FILE_NOT_FOUND',

  // Đăng nhập
  AUTH_UNAUTHENTICATED: 'AUTH_UNAUTHENTICATED',
  AUTH_FORBIDDEN: 'AUTH_FORBIDDEN',
  AUTH_INVALID_CREDENTIALS: 'AUTH_INVALID_CREDENTIALS',
  /** Mật khẩu hiện tại không đúng khi đổi mật khẩu. */
  AUTH_WRONG_PASSWORD: 'AUTH_WRONG_PASSWORD',
  /** Liên kết đặt mật khẩu sai, đã dùng hoặc hết hạn. */
  SET_PASSWORD_LINK_INVALID: 'SET_PASSWORD_LINK_INVALID',

  // Tài khoản
  ACCOUNT_EMAIL_TAKEN: 'ACCOUNT_EMAIL_TAKEN',
  /** Tự khóa hoặc tự đổi vai trò của mình. */
  ACCOUNT_SELF_CHANGE: 'ACCOUNT_SELF_CHANGE',
  /** Không còn chủ quán nào đang hoạt động. */
  ACCOUNT_LAST_OWNER: 'ACCOUNT_LAST_OWNER',
  /** Gửi lại lời mời cho tài khoản không còn chờ đặt mật khẩu. */
  ACCOUNT_NOT_INVITED: 'ACCOUNT_NOT_INVITED',
  /** Tài khoản đang bị khóa. */
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',

  // Nhật ký email
  /** Không phải email mới nhất, hoặc loại email không gửi lại được. */
  EMAIL_NOT_RESENDABLE: 'EMAIL_NOT_RESENDABLE',

  // Bảng giá
  PRICE_NAME_TAKEN: 'PRICE_NAME_TAKEN',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

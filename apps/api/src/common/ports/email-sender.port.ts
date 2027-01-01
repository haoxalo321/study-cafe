export const EMAIL_SENDER = Symbol('EMAIL_SENDER');

/** Cách gửi email, chọn bằng `EMAIL_DRIVER` (ADR-008). Thêm cách gửi = một adapter trong `core/email/`. */
export const EmailDriver = {
  /** Mặc định: không gửi, kết quả ghi là chưa gửi được. */
  DISABLED: 'disabled',
  /** Máy dev: ghi mỗi thư thành một tệp HTML trong `.mail/`, không gửi ra ngoài. */
  FILE: 'file',
  /** Gửi thật qua máy chủ SMTP, hiện dùng Gmail. */
  SMTP: 'smtp',
} as const;
export type EmailDriver = (typeof EmailDriver)[keyof typeof EmailDriver];

export interface OutgoingEmail {
  to: { email: string; name: string };
  subject: string;
  html: string;
  text: string;
}

export interface EmailSenderPort {
  /** Gửi xong mới trả về. Không gửi được thì ném lỗi, câu lỗi dành cho log. */
  send(email: OutgoingEmail): Promise<void>;
}

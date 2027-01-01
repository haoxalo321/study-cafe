import type { EmailKind, EmailStatus } from '../../domain/email-log.js';

export const EMAIL_LOG_REPOSITORY = Symbol('EMAIL_LOG_REPOSITORY');

/** Kết quả gửi từng thư. Không lưu nội dung và liên kết (ADR-008). */
export interface EmailLogRepositoryPort {
  add(log: {
    userId: string;
    kind: EmailKind;
    status: EmailStatus;
    error: string | null;
    createdAt: Date;
  }): Promise<void>;
  /** Kết quả của thư gần nhất thuộc loại này, theo tài khoản. */
  latest(userIds: readonly string[], kind: EmailKind): Promise<Map<string, EmailStatus>>;
}

import type { EmailKind, EmailStatus } from '@cafe/shared';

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
  /** `isLatest`: chưa có email nào cùng loại gửi cho người này sau đó. */
  find(id: string): Promise<{ userId: string; kind: EmailKind; isLatest: boolean } | null>;
}

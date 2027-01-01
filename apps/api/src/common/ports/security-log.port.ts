import type { LoginFailureReason, SecurityEventType } from '@cafe/shared';

export const SECURITY_LOG = Symbol('SECURITY_LOG');

export interface SecurityEventEntry {
  type: SecurityEventType;
  /** Tài khoản liên quan. null = email không có tài khoản: không lưu email người ta đã gõ. */
  userId: string | null;
  reason?: LoginFailureReason;
}

/** Nhật ký bảo mật (spec 04). Mã request và thời điểm do adapter tự lấy. */
export interface SecurityLogPort {
  /** Việc đã làm: ghi trong transaction hiện hành, ghi lỗi thì việc đó cũng không được lưu. */
  record(entry: SecurityEventEntry): Promise<void>;
  /** Việc bị từ chối: ghi ngoài transaction, gộp các lần giống nhau. Không ném lỗi, câu trả lời cho người dùng giữ nguyên. */
  recordRejected(entry: SecurityEventEntry): Promise<void>;
}

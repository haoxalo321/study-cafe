import { z } from 'zod';
import { AUDIT_ENTITIES, AuditAction, AuditActorKind, type AuditEntity } from '../../enums/audit.enum.js';
import { EMAIL_KINDS, type EmailKind, type EmailStatus, EmailStatusFilter } from '../../enums/email.enum.js';
import type { Role } from '../../enums/role.enum.js';
import {
  type LoginFailureReason,
  SECURITY_EVENT_TYPES,
  type SecurityEventType,
} from '../../enums/security-event.enum.js';
import { dateOnlySchema, pageQuerySchema, uuidSchema } from '../common/primitives.js';

/** Ngày giờ Việt Nam, gồm cả hai đầu. */
const logQuerySchema = pageQuerySchema.extend({
  from: dateOnlySchema.optional(),
  to: dateOnlySchema.optional(),
});

/** Nhật ký thay đổi (spec 04). `search`: tên bản ghi, tên hoặc email người làm. */
export const listAuditLogsQuerySchema = logQuerySchema.extend({
  entity: z.enum(AUDIT_ENTITIES).optional(),
  action: z.enum(AuditAction).optional(),
  actor: z.enum(AuditActorKind).optional(),
  /** Các lần đổi của một bản ghi. */
  recordId: uuidSchema.optional(),
});
export type ListAuditLogsQuery = z.infer<typeof listAuditLogsQuerySchema>;

export type AuditValue = string | number | boolean | string[] | null;

export interface AuditChange {
  /** Tên cột. */
  field: string;
  /** Đã đổi nhưng nhật ký không giữ giá trị. */
  hidden: boolean;
  from: AuditValue;
  to: AuditValue;
}

export interface AuditLogItem {
  id: string;
  at: string;
  action: AuditAction;
  entity: AuditEntity;
  recordId: string;
  /** Tên bản ghi lúc đó. */
  label: string | null;
  /** null = hệ thống tự làm. `role`: vai trò lúc đó. */
  actor: { fullName: string; email: string; role: Role } | null;
  requestId: string | null;
  changes: AuditChange[];
}

/** Nhật ký bảo mật (spec 04). `search`: tên hoặc email. */
export const listSecurityLogsQuerySchema = logQuerySchema.extend({
  type: z.enum(SECURITY_EVENT_TYPES).optional(),
});
export type ListSecurityLogsQuery = z.infer<typeof listSecurityLogsQuerySchema>;

export interface SecurityLogItem {
  id: string;
  type: SecurityEventType;
  reason: LoginFailureReason | null;
  /** null = email không có tài khoản. */
  account: { fullName: string; email: string } | null;
  /** Số lần giống nhau trong khoảng 10 phút, gộp thành một dòng. */
  count: number;
  /** Lần gần nhất. */
  at: string;
}

/** Nhật ký email (spec 05). `search`: tên hoặc email người nhận. */
export const listEmailLogsQuerySchema = logQuerySchema.extend({
  kind: z.enum(EMAIL_KINDS).optional(),
  status: z.enum(EmailStatusFilter).optional(),
});
export type ListEmailLogsQuery = z.infer<typeof listEmailLogsQuerySchema>;

export interface EmailLogItem {
  id: string;
  kind: EmailKind;
  status: EmailStatus;
  /** Câu báo lỗi của máy chủ gửi thư. */
  error: string | null;
  recipient: { fullName: string; email: string };
  at: string;
  canResend: boolean;
}

export interface EmailResendResult {
  sent: boolean;
}

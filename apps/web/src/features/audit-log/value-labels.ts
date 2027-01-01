import { AuditEntity } from '@cafe/shared';
import type { Messages } from '@/lib/i18n/messages';

/** Cột nào cũng có tên: `apps/api/test/audit-log.e2e-spec.ts` so với database. */
export type AuditField = keyof Messages['audit-log']['field'];

type LabelGroup = keyof Messages['label'];

/** Nhóm nhãn của giá trị có sẵn (trạng thái, loại…), theo bảng và cột. */
export const VALUE_LABEL_GROUPS: Record<AuditEntity, Partial<Record<AuditField, LabelGroup>>> = {
  [AuditEntity.ACCOUNT]: { role: 'role', status: 'accountStatus' },
  [AuditEntity.TICKET_TYPE]: {},
  [AuditEntity.EXTRA_ITEM]: {},
  [AuditEntity.ZONE]: {},
  [AuditEntity.SEAT_TYPE]: { shape: 'seatShape' },
  [AuditEntity.SEAT]: {},
  [AuditEntity.BOOKING]: { closing: 'bookingStatus' },
};

/** Nhãn mà trang chi tiết phải gửi xuống trình duyệt: tên nhóm tính lúc chạy nên máy không tự tìm ra. */
export const AUDIT_LABEL_GROUPS = [
  ...new Set(Object.values(VALUE_LABEL_GROUPS).flatMap((fields) => Object.values(fields))),
];

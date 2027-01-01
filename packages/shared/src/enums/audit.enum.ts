/** Việc đã làm với một bản ghi (spec 04). */
export const AuditAction = {
  CREATED: 'CREATED',
  UPDATED: 'UPDATED',
  DELETED: 'DELETED',
} as const;
export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

/** Ai làm: một người, hay hệ thống tự làm. */
export const AuditActorKind = { PERSON: 'PERSON', SYSTEM: 'SYSTEM' } as const;
export type AuditActorKind = (typeof AuditActorKind)[keyof typeof AuditActorKind];

/** Bảng hiển thị trong nhật ký thay đổi. Bảng mới gọi `enable_audit` trong migration rồi thêm vào đây. */
export const AuditEntity = {
  ACCOUNT: 'staff_users',
  TICKET_TYPE: 'ticket_types',
  EXTRA_ITEM: 'extra_items',
  ZONE: 'zones',
  SEAT_TYPE: 'seat_types',
  SEAT: 'seats',
  BOOKING: 'bookings',
} as const;
export type AuditEntity = (typeof AuditEntity)[keyof typeof AuditEntity];
export const AUDIT_ENTITIES = Object.values(AuditEntity);

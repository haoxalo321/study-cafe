import { ErrorCode } from '@cafe/shared';
import { ConflictError } from '../errors/domain-error.js';
import { msg } from '../i18n/msg.js';

export const RECORD_VERSION = Symbol('RECORD_VERSION');

/** Loại bản ghi nhiều người cùng sửa được. */
export const VersionedRecord = {
  ACCOUNT: 'account',
  TICKET_TYPE: 'ticketType',
  EXTRA_ITEM: 'extraItem',
  ZONE: 'zone',
  SEAT_TYPE: 'seatType',
  BOOKING: 'booking',
} as const;
export type VersionedRecord = (typeof VersionedRecord)[keyof typeof VersionedRecord];

/** Phiên bản web gửi lên; `undefined` = tab mở từ trước khi có tính năng này. */
export type SeenVersion = string | undefined;

export class StaleVersionError extends ConflictError {
  constructor() {
    super(ErrorCode.STALE_VERSION, msg('common.record.stale'));
  }
}

export interface RecordVersionPort {
  /**
   * Mở bản ghi để sửa, gọi TRONG transaction: khóa dòng tới hết transaction → `load` → so phiên bản.
   *
   * - `load` phải đọc bản ghi và kiểm phạm vi / quyền: ngoài phạm vi ra 404 trước khi so.
   * - Đọc sau khi khóa nên 2 request cùng lúc không ghi đè nhau, kể cả khi không gửi phiên bản.
   * - Lệch phiên bản → `StaleVersionError`.
   */
  open<T>(record: VersionedRecord, id: string, seen: SeenVersion, load: () => Promise<T>): Promise<T>;
}

import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import {
  type RecordVersionPort,
  type SeenVersion,
  StaleVersionError,
  VersionedRecord,
} from '../../common/ports/record-version.port.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaTxHost } from './prisma-tx.js';

/** Bảng và cột khóa của từng loại — giá trị cố định, không lấy từ request. */
const SOURCE: Record<VersionedRecord, { table: Prisma.Sql; key: Prisma.Sql }> = {
  [VersionedRecord.ACCOUNT]: { table: Prisma.sql`staff_users`, key: Prisma.sql`id` },
  [VersionedRecord.TICKET_TYPE]: { table: Prisma.sql`ticket_types`, key: Prisma.sql`id` },
  [VersionedRecord.EXTRA_ITEM]: { table: Prisma.sql`extra_items`, key: Prisma.sql`id` },
  [VersionedRecord.ZONE]: { table: Prisma.sql`zones`, key: Prisma.sql`id` },
  [VersionedRecord.SEAT_TYPE]: { table: Prisma.sql`seat_types`, key: Prisma.sql`id` },
  [VersionedRecord.BOOKING]: { table: Prisma.sql`bookings`, key: Prisma.sql`id` },
};

@Injectable()
export class RecordVersionAdapter implements RecordVersionPort {
  constructor(private readonly txHost: TransactionHost) {}

  async open<T>(record: VersionedRecord, id: string, seen: SeenVersion, load: () => Promise<T>): Promise<T> {
    const { table, key } = SOURCE[record];
    // Cùng dạng với `Date.toISOString()` mà API trả ở `version`. NO KEY UPDATE: không chặn việc thêm bản ghi con.
    const [row] = await (this.txHost as PrismaTxHost).tx.$queryRaw<{ version: string }[]>`
      SELECT to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS version
      FROM ${table} WHERE ${key} = ${id}::uuid FOR NO KEY UPDATE`;
    const loaded = await load();
    if (row && seen !== undefined && seen !== row.version) throw new StaleVersionError();
    return loaded;
  }
}

import { Inject, Injectable, Logger } from '@nestjs/common';
import { DAY_MS } from '@cafe/shared';
import { CLOCK, type ClockPort } from '../../common/ports/clock.port.js';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from './prisma.service.js';

/** Mỗi câu dọn ít dòng để không chạm giới hạn thời gian của database. */
const BATCH_SIZE = 5_000;
/** Còn dở thì lượt ngày mai dọn tiếp, không để Function bị ngắt giữa chừng. */
const MAX_BATCHES = 20;

/** Bảng chỉ tăng, và số ngày giữ kể từ cột thời gian ghi ở đây (spec 04). Bảng mới loại này phải thêm vào. */
const RETENTION = [
  { table: 'sessions', column: 'expires_at', days: 0 },
  // Giữ thêm một ngày sau khi hết hạn: giới hạn số thư mỗi giờ đếm trên bảng này.
  { table: 'password_tokens', column: 'expires_at', days: 1 },
  { table: 'login_attempts', column: 'created_at', days: 1 },
  { table: 'idempotency_keys', column: 'created_at', days: 1 },
  { table: 'email_logs', column: 'created_at', days: 90 },
  { table: 'security_events', column: 'last_at', days: 180 },
  // Database không cho xóa dòng mới hơn 12 tháng (trigger `append_only`).
  { table: 'audit_logs', column: 'created_at', days: 730 },
] as const;
/** Thông tin về khách được xóa trắng, dòng vẫn còn. Cột đầu tiên luôn có giá trị khi chưa xóa. */
const ERASURE = [
  { table: 'bookings', column: 'starts_at', days: 90, erase: ['guest_name', 'note', 'cancel_reason'] },
] as const;
type Table = (typeof RETENTION | typeof ERASURE)[number]['table'];

/** Dọn dữ liệu quá hạn giữ. Hai lượt chạy cùng lúc không sao: dòng đã dọn thì lượt kia bỏ qua. */
@Injectable()
export class DataRetention {
  private readonly logger = new Logger(DataRetention.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(CLOCK) private readonly clock: ClockPort,
  ) {}

  /** Trả số dòng đã dọn ở từng bảng. */
  async run(): Promise<Partial<Record<Table, number>>> {
    const cleaned: Partial<Record<Table, number>> = {};
    // Tên bảng và cột lấy từ hai danh sách cố định ở trên, không lấy từ request.
    for (const { table, column, days } of RETENTION) {
      const [source, time] = [Prisma.raw(table), Prisma.raw(column)];
      cleaned[table] = await this.inBatches(
        Prisma.sql`DELETE FROM ${source} WHERE ctid IN
          (SELECT ctid FROM ${source} WHERE ${time} < ${this.daysAgo(days)} LIMIT ${BATCH_SIZE})`,
      );
    }
    for (const { table, column, days, erase } of ERASURE) {
      const [source, time, mark] = [Prisma.raw(table), Prisma.raw(column), Prisma.raw(erase[0])];
      const blank = Prisma.raw(erase.map((name) => `${name} = NULL`).join(', '));
      cleaned[table] = await this.inBatches(
        Prisma.sql`UPDATE ${source} SET ${blank} WHERE ctid IN
          (SELECT ctid FROM ${source} WHERE ${time} < ${this.daysAgo(days)} AND ${mark} IS NOT NULL LIMIT ${BATCH_SIZE})`,
      );
    }
    this.logger.log(`Đã dọn dữ liệu quá hạn: ${JSON.stringify(cleaned)}`);
    return cleaned;
  }

  private daysAgo(days: number): Date {
    return new Date(this.clock.now().getTime() - days * DAY_MS);
  }

  private async inBatches(statement: Prisma.Sql): Promise<number> {
    let total = 0;
    for (let batch = 0; batch < MAX_BATCHES; batch++) {
      const count = await this.prisma.$executeRaw(statement);
      total += count;
      if (count < BATCH_SIZE) break;
    }
    return total;
  }
}

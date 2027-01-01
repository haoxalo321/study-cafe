import { Inject, Injectable, Logger } from '@nestjs/common';
import { CLOCK, type ClockPort } from '../../common/ports/clock.port.js';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from './prisma.service.js';

const DAY_MS = 86_400_000;
/** Mỗi câu xóa ít dòng để không chạm giới hạn thời gian của database. */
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
type Table = (typeof RETENTION)[number]['table'];

/** Xóa dữ liệu quá hạn giữ. Hai lượt chạy cùng lúc không sao: dòng đã xóa thì lượt kia bỏ qua. */
@Injectable()
export class DataRetention {
  private readonly logger = new Logger(DataRetention.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(CLOCK) private readonly clock: ClockPort,
  ) {}

  /** Trả số dòng đã xóa ở từng bảng. */
  async run(): Promise<Partial<Record<Table, number>>> {
    const removed: Partial<Record<Table, number>> = {};
    for (const { table, column, days } of RETENTION)
      removed[table] = await this.purge(table, column, new Date(this.clock.now().getTime() - days * DAY_MS));
    this.logger.log(`Đã dọn dữ liệu quá hạn: ${JSON.stringify(removed)}`);
    return removed;
  }

  private async purge(table: Table, column: string, before: Date): Promise<number> {
    // Tên bảng và cột lấy từ danh sách cố định ở trên, không lấy từ request.
    const [source, time] = [Prisma.raw(table), Prisma.raw(column)];
    let total = 0;
    for (let batch = 0; batch < MAX_BATCHES; batch++) {
      const count = await this.prisma.$executeRaw`
        DELETE FROM ${source} WHERE ctid IN (SELECT ctid FROM ${source} WHERE ${time} < ${before} LIMIT ${BATCH_SIZE})`;
      total += count;
      if (count < BATCH_SIZE) break;
    }
    return total;
  }
}

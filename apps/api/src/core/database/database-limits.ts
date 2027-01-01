import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

const NO_LIMIT = '0';

/**
 * Migration `db_time_limits` đặt giới hạn cho tài khoản CHẠY migration. Hạ tầng dùng 2 tài khoản riêng (migrate / API), hoặc
 * DB khôi phục từ bản sao, thì giới hạn không có ở kết nối của API mà không ai biết → nhắc lúc khởi động.
 */
@Injectable()
export class DatabaseLimits implements OnApplicationBootstrap {
  private readonly logger = new Logger(DatabaseLimits.name);

  constructor(private readonly prisma: PrismaService) {}

  onApplicationBootstrap(): void {
    void this.check();
  }

  async check(): Promise<void> {
    try {
      const rows = await this.prisma.$queryRaw<{ value: string }[]>`
        SELECT current_setting('statement_timeout') AS value`;
      if (rows[0]?.value === NO_LIMIT) {
        this.logger.warn('DB chưa giới hạn thời gian câu SQL cho tài khoản của API');
      }
    } catch (error) {
      this.logger.warn(`Không kiểm được giới hạn thời gian của DB: ${String(error)}`);
    }
  }
}

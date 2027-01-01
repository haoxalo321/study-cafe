import { Inject, Injectable, OnApplicationShutdown } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { attachDatabasePool } from '@vercel/functions';
import pg from 'pg';
import { ENV, type Env } from '../../config/env.js';
import { PrismaClient } from '../../generated/prisma/client.js';
import { boundedClient } from './bounded-client.js';

/** Hết kết nối rảnh hoặc không nối được thì báo bận. Dài hơn thời gian Neon thức dậy sau khi ngủ. */
const CONNECTION_WAIT_MS = 15_000;

/** Một PrismaClient (1 connection pool) cho cả process. */
@Injectable()
export class PrismaService extends PrismaClient implements OnApplicationShutdown {
  constructor(@Inject(ENV) env: Pick<Env, 'DATABASE_URL' | 'DB_POOL_MAX' | 'DB_QUERY_TIMEOUT_MS'>) {
    const pool = new pg.Pool({
      connectionString: env.DATABASE_URL,
      max: env.DB_POOL_MAX,
      Client: boundedClient(env.DB_QUERY_TIMEOUT_MS),
      connectionTimeoutMillis: CONNECTION_WAIT_MS,
      // Giới hạn câu SQL, khóa đặt ở DB bằng migration `db_time_limits`: truyền ở đây thì PgBouncer của Neon từ chối.
    });
    // Vercel: đóng kết nối rảnh trước khi Function bị tạm dừng. Nơi khác không có tác dụng.
    attachDatabasePool(pool);
    super({ adapter: new PrismaPg(pool, { disposeExternalPool: true }) });
  }

  /** Sau khi HTTP đã đóng: request đang chạy vẫn cần DB. */
  async onApplicationShutdown(): Promise<void> {
    await this.$disconnect();
  }
}

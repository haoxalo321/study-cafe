import { Controller, Get, Inject } from '@nestjs/common';
import argon2 from 'argon2';
import { DATABASE } from './database.js';
import type { PrismaClient } from './generated/prisma/client.js';

const STARTED_AT = Date.now();
let served = 0;

async function timed<T>(run: () => Promise<T>): Promise<{ value: T; ms: number }> {
  const start = performance.now();
  const value = await run();
  return { value, ms: Math.round(performance.now() - start) };
}

/** Chỉ để đo ở bước deploy thử (spec 02 mục 2). Xóa khi dựng bộ khung. */
@Controller()
export class ProbeController {
  // Ghi rõ @Inject: không phụ thuộc việc nơi build có sinh metadata cho decorator hay không.
  constructor(@Inject(DATABASE) private readonly db: PrismaClient) {}

  @Get('health')
  health() {
    return { status: 'ok', commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null };
  }

  @Get('probe')
  async probe() {
    served += 1;
    const query = await timed(() => this.db.$queryRaw<{ now: Date }[]>`SELECT now() AS now`);
    const hash = await timed(() => argon2.hash('mật khẩu thử', { type: argon2.argon2id }));
    const verify = await timed(() => argon2.verify(hash.value, 'mật khẩu thử'));
    return {
      firstRequest: served === 1,
      uptimeMs: Date.now() - STARTED_AT,
      region: process.env.VERCEL_REGION ?? null,
      node: process.version,
      databaseTime: query.value[0]?.now ?? null,
      databaseMs: query.ms,
      hashMs: hash.ms,
      verifyMs: verify.ms,
      argon2id: hash.value.startsWith('$argon2id$') && verify.value,
    };
  }
}

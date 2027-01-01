import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { API_ROUTES, apiUrl, Role } from '@cafe/shared';
import request from 'supertest';
import type { PrismaService } from '../src/core/database/prisma.service.js';
import { httpOf, loginAs } from './support/http.js';
import {
  createAccount,
  createTestApp,
  resetDatabase,
  TEST_CRON_SECRET,
  type TestClock,
} from './support/test-app.js';

const EMAIL = 'owner@test.local';
const DAY_MS = 86_400_000;

describe('Dọn dữ liệu quá hạn (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let clock: TestClock;

  const run = (authorization = `Bearer ${TEST_CRON_SECRET}`) =>
    request(httpOf(app)).get(apiUrl(API_ROUTES.JOB_RETENTION)).set('Authorization', authorization);

  beforeAll(async () => {
    ({ app, prisma, clock } = await createTestApp());
  });
  beforeEach(async () => {
    clock.reset();
    await resetDatabase(prisma);
  });
  afterAll(() => app.close());

  it('thiếu khóa hoặc sai khóa → như không có đường dẫn này', async () => {
    await run('').expect(404);
    await run('Bearer sai').expect(404);
  });

  it('chỉ xóa dữ liệu quá hạn giữ', async () => {
    const { id: userId } = await createAccount(prisma, { email: EMAIL, role: Role.OWNER });
    await loginAs(app, EMAIL);
    await prisma.idempotencyKey.create({
      data: { userId, key: randomUUID(), route: 'POST /x', requestHash: 'x' },
    });
    await prisma.auditLog.create({
      data: {
        action: 'CREATED',
        entity: 'staff_users',
        recordId: userId,
        changes: {},
        createdAt: new Date(Date.now() - 800 * DAY_MS),
      },
    });
    const logs = await prisma.auditLog.count();
    await run().expect(200);
    expect(await prisma.session.count()).toBe(1);
    expect(await prisma.idempotencyKey.count()).toBe(1);
    expect(await prisma.auditLog.count()).toBe(logs - 1);

    clock.advance(200 * DAY_MS);
    await run().expect(200);
    expect(await prisma.session.count()).toBe(0);
    expect(await prisma.idempotencyKey.count()).toBe(0);
    expect(await prisma.securityEvent.count()).toBe(0);
    expect(await prisma.auditLog.count()).toBe(logs - 1);
  });

  it('bảng chỉ tăng nào cũng có thời hạn giữ', async () => {
    const tables = (await run().expect(200)).body as { data: Record<string, number> };
    const rows = await prisma.$queryRaw<{ name: string }[]>`
      SELECT table_name AS name FROM information_schema.tables t
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> '_prisma_migrations'
         AND NOT EXISTS (SELECT 1 FROM information_schema.columns c
                          WHERE c.table_schema = 'public' AND c.table_name = t.table_name AND c.column_name = 'updated_at')`;
    // Bảng không có `updated_at` là bảng chỉ ghi thêm.
    expect(rows.filter(({ name }) => !(name in tables.data))).toEqual([]);
  });
});

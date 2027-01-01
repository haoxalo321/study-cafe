import type { INestApplication } from '@nestjs/common';
import {
  AccountStatus,
  API_ROUTES,
  apiUrl,
  ErrorCode,
  LoginFailureReason,
  Role,
  SecurityEventType,
  type SecurityLogItem,
} from '@cafe/shared';
import request from 'supertest';
import type { PrismaService } from '../src/core/database/prisma.service.js';
import { httpOf, login, loginAs } from './support/http.js';
import {
  createAccount,
  createTestApp,
  resetDatabase,
  TEST_PASSWORD,
  type TestClock,
} from './support/test-app.js';

const OWNER = 'owner@test.local';
const LOCKED = 'locked@test.local';
const WINDOW_MS = 10 * 60_000;

describe('Nhật ký bảo mật (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let clock: TestClock;

  const list = async (query: object = {}): Promise<SecurityLogItem[]> => {
    const cookie = await loginAs(app, OWNER);
    const res = await request(httpOf(app))
      .get(apiUrl(API_ROUTES.SECURITY_LOGS))
      .query(query)
      .set('Cookie', cookie)
      .expect(200);
    return (res.body as { data: SecurityLogItem[] }).data;
  };

  beforeAll(async () => {
    ({ app, prisma, clock } = await createTestApp());
  });
  beforeEach(async () => {
    clock.reset();
    // Đứng ở đầu một khung 10 phút để các lần thử không rơi vào hai khung.
    clock.advance(WINDOW_MS - (Date.now() % WINDOW_MS));
    await resetDatabase(prisma);
    await createAccount(prisma, { email: OWNER, role: Role.OWNER });
    await createAccount(prisma, { email: LOCKED, role: Role.STAFF, status: AccountStatus.LOCKED });
  });
  afterAll(() => app.close());

  it('đăng nhập bị từ chối: ghi đúng lý do, gộp các lần giống nhau, không lưu email lạ', async () => {
    await login(app, OWNER, 'sai-mat-khau').expect(401);
    await login(app, OWNER, 'sai-mat-khau-2').expect(401);
    await login(app, LOCKED).expect(401);
    await login(app, 'la@test.local').expect(401);

    const failed = await list({ type: SecurityEventType.LOGIN_FAILED });
    expect(failed).toHaveLength(3);
    expect(failed).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          reason: LoginFailureReason.WRONG_PASSWORD,
          count: 2,
          account: expect.objectContaining({ email: OWNER }) as unknown,
        }),
        expect.objectContaining({ reason: LoginFailureReason.ACCOUNT_LOCKED, count: 1 }),
        expect.objectContaining({ reason: LoginFailureReason.UNKNOWN_EMAIL, account: null }),
      ]),
    );
    expect(JSON.stringify(await prisma.securityEvent.findMany())).not.toContain('la@test.local');
  });

  it('đổi mật khẩu: ghi lần sai và lần thành công; tìm theo email', async () => {
    const cookie = await loginAs(app, OWNER);
    const change = (currentPassword: string) =>
      request(httpOf(app))
        .post(apiUrl(API_ROUTES.AUTH_CHANGE_PASSWORD))
        .set('Cookie', cookie)
        .send({ currentPassword, newPassword: 'Moi@1234567' });
    expect((await change('sai-mat-khau')).body).toMatchObject({
      error: { code: ErrorCode.AUTH_WRONG_PASSWORD },
    });
    await change(TEST_PASSWORD).expect(204);
    const types = (await prisma.securityEvent.findMany({ orderBy: { id: 'asc' } })).map((e) => e.type);
    expect(types).toEqual([
      SecurityEventType.LOGIN_SUCCEEDED,
      SecurityEventType.PASSWORD_CHANGE_FAILED,
      SecurityEventType.PASSWORD_CHANGED,
    ]);
  });
});

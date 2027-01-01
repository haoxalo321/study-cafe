import type { INestApplication } from '@nestjs/common';
import {
  AccountStatus,
  API_ROUTES,
  apiUrl,
  ErrorCode,
  PERMISSIONS,
  Role,
  SESSION_COOKIE,
} from '@cafe/shared';
import request from 'supertest';
import type { PrismaService } from '../src/core/database/prisma.service.js';
import { httpOf, login, loginAs } from './support/http.js';
import {
  createAccount,
  createTestApp,
  resetDatabase,
  TEST_PASSWORD,
  TEST_WEB_ORIGIN,
  type TestClock,
} from './support/test-app.js';

const OWNER = 'owner@test.local';
const STAFF = 'staff@test.local';
const ME = apiUrl(API_ROUTES.AUTH_ME);
const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

describe('Đăng nhập (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let clock: TestClock;
  const me = (cookie: string) => request(httpOf(app)).get(ME).set('Cookie', cookie);

  beforeAll(async () => {
    ({ app, prisma, clock } = await createTestApp());
  });
  beforeEach(async () => {
    clock.reset();
    await resetDatabase(prisma);
    await createAccount(prisma, { email: OWNER, role: Role.OWNER });
    await createAccount(prisma, { email: STAFF, role: Role.STAFF });
  });
  afterAll(() => app.close());

  it('đúng mật khẩu → cookie HttpOnly, database chỉ giữ bản băm, xem được thông tin của mình', async () => {
    const res = await login(app, ` ${OWNER.toUpperCase()} `.trim()).expect(200);
    expect(res.body).toMatchObject({ data: { email: OWNER, role: Role.OWNER, permissions: PERMISSIONS } });
    const [cookie = ''] = res.headers['set-cookie'] as unknown as string[];
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);

    const token = cookie.split(';')[0]!.slice(SESSION_COOKIE.length + 1);
    const [session] = await prisma.session.findMany();
    expect(session!.tokenHash).not.toBe(token);

    await me(`${SESSION_COOKIE}=${token}`).expect(200);
    await me(`${SESSION_COOKIE}=${session!.tokenHash}`).expect(401);
  });

  it('BR-10: sai email, sai mật khẩu, bị khóa, chưa đặt mật khẩu → cùng một câu trả lời', async () => {
    await createAccount(prisma, {
      email: 'locked@test.local',
      role: Role.STAFF,
      status: AccountStatus.LOCKED,
    });
    await createAccount(prisma, { email: 'new@test.local', role: Role.STAFF, status: AccountStatus.INVITED });
    const answers = await Promise.all([
      login(app, 'nobody@test.local').expect(401),
      login(app, STAFF, 'sai mật khẩu').expect(401),
      login(app, 'locked@test.local').expect(401),
      login(app, 'new@test.local').expect(401),
    ]);
    expect(new Set(answers.map((res) => JSON.stringify(res.body))).size).toBe(1);
    expect(answers[0]!.body).toMatchObject({ error: { code: ErrorCode.AUTH_INVALID_CREDENTIALS } });
  });

  it('BR-9: sai 5 lần thì chờ 15 phút, kể cả khi gửi cùng lúc; email khác không bị ảnh hưởng', async () => {
    const wrong = await Promise.all(Array.from({ length: 8 }, () => login(app, STAFF, 'sai')));
    expect(wrong.filter((res) => res.status === 401)).toHaveLength(5);
    expect(wrong.filter((res) => res.status === 429)).toHaveLength(3);

    const blocked = await login(app, STAFF).expect(429);
    expect(blocked.body).toMatchObject({ error: { message: expect.stringContaining('15 phút') as string } });
    await login(app, OWNER).expect(200);

    clock.advance(15 * MINUTE_MS);
    await login(app, STAFF).expect(200);
    await login(app, STAFF, 'sai').expect(401);
  });

  it('BR-11: khóa tài khoản thì thao tác kế tiếp bị từ chối; phiên hết hạn sau 7 ngày', async () => {
    const [staff, owner] = [await loginAs(app, STAFF), await loginAs(app, OWNER)];
    await me(staff).expect(200);
    await prisma.staffUser.update({ where: { email: STAFF }, data: { status: AccountStatus.LOCKED } });
    await me(staff).expect(401);

    clock.advance(7 * DAY_MS - MINUTE_MS);
    await me(owner).expect(200);
    clock.advance(MINUTE_MS + 1000);
    await me(owner).expect(401);
  });

  it('đăng xuất xóa phiên; đăng nhập lại trên cùng trình duyệt thay phiên cũ', async () => {
    const first = await loginAs(app, STAFF);
    await request(httpOf(app))
      .post(apiUrl(API_ROUTES.AUTH_LOGIN))
      .set('Cookie', first)
      .send({ email: STAFF, password: TEST_PASSWORD })
      .expect(200);
    expect(await prisma.session.count()).toBe(1);
    await me(first).expect(401);

    const second = await loginAs(app, STAFF);
    await request(httpOf(app)).post(apiUrl(API_ROUTES.AUTH_LOGOUT)).set('Cookie', second).expect(204);
    await me(second).expect(401);
  });

  it('yêu cầu thay đổi dữ liệu do web khác gửi → 403', async () => {
    const post = () =>
      request(httpOf(app))
        .post(apiUrl(API_ROUTES.AUTH_LOGIN))
        .send({ email: STAFF, password: TEST_PASSWORD });
    const rejected = await post().set('Sec-Fetch-Site', 'cross-site').expect(403);
    expect(rejected.body).toMatchObject({ error: { code: ErrorCode.CROSS_SITE_REQUEST } });
    await post().set('Origin', 'https://web-khac.example').expect(403);
    await post().set('Origin', TEST_WEB_ORIGIN).expect(200);
  });
});

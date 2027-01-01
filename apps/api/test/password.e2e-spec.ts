import type { INestApplication } from '@nestjs/common';
import { AccountStatus, API_ROUTES, apiUrl, type ApiRoute, ErrorCode, Role } from '@cafe/shared';
import request from 'supertest';
import type { PrismaService } from '../src/core/database/prisma.service.js';
import { httpOf, login, loginAs } from './support/http.js';
import {
  createAccount,
  createTestApp,
  resetDatabase,
  TEST_PASSWORD,
  type TestClock,
  type TestMailbox,
} from './support/test-app.js';

const STAFF = 'staff@test.local';
const NEW_PASSWORD = 'mật khẩu mới 1';
const MINUTE_MS = 60_000;

describe('Đặt lại và đổi mật khẩu (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let clock: TestClock;
  let mailbox: TestMailbox;
  let settled: () => Promise<void>;

  const post = (route: ApiRoute, body: object, cookie = '') =>
    request(httpOf(app)).post(apiUrl(route)).set('Cookie', cookie).send(body);
  const forgot = async (email: string) => {
    const res = await post(API_ROUTES.AUTH_FORGOT_PASSWORD, { email });
    await settled();
    return res;
  };
  const setPassword = (token: string, newPassword = NEW_PASSWORD) =>
    post(API_ROUTES.AUTH_SET_PASSWORD, { token, newPassword });
  const change = (cookie: string, currentPassword: string, newPassword = NEW_PASSWORD) =>
    post(API_ROUTES.AUTH_CHANGE_PASSWORD, { currentPassword, newPassword }, cookie);
  const me = (cookie: string) => request(httpOf(app)).get(apiUrl(API_ROUTES.AUTH_ME)).set('Cookie', cookie);

  beforeAll(async () => {
    ({ app, prisma, clock, mailbox, settled } = await createTestApp());
  });
  beforeEach(async () => {
    await settled();
    clock.reset();
    mailbox.reset();
    await resetDatabase(prisma);
    await createAccount(prisma, { email: STAFF, role: Role.STAFF, fullName: 'Nguyễn <b>Đạt</b>' });
  });
  afterAll(() => app.close());

  it('BR-5: nhận thư, đặt mật khẩu mới, liên kết chỉ dùng được một lần', async () => {
    const old = await loginAs(app, STAFF);
    await forgot(STAFF);
    const token = mailbox.tokenFor(STAFF);
    expect(token).not.toBe('');
    expect(mailbox.sent[0]!.html).toContain('Nguyễn &lt;b&gt;Đạt&lt;/b&gt;');
    expect(JSON.stringify(await prisma.passwordToken.findMany())).not.toContain(token);

    const target = await post(API_ROUTES.AUTH_SET_PASSWORD_CHECK, { token }).expect(200);
    expect(target.body).toEqual({ data: { email: STAFF, fullName: 'Nguyễn <b>Đạt</b>' } });

    const both = await Promise.all([setPassword(token), setPassword(token)]);
    expect(both.map((res) => res.status).sort((a, b) => a - b)).toEqual([204, 409]);
    const again = await setPassword(token).expect(409);
    expect(again.body).toMatchObject({ error: { code: ErrorCode.SET_PASSWORD_LINK_INVALID } });

    await me(old).expect(401);
    await login(app, STAFF).expect(401);
    await login(app, STAFF, NEW_PASSWORD).expect(200);
    await settled();
    expect(mailbox.to(STAFF).at(-1)!.subject).toBe('Mật khẩu của bạn vừa được thay đổi');
  });

  it('BR-5: liên kết hết hạn sau 30 phút, tối đa 3 thư mỗi giờ kể cả khi gửi cùng lúc', async () => {
    await Promise.all(Array.from({ length: 5 }, () => forgot(STAFF)));
    expect(mailbox.to(STAFF)).toHaveLength(3);
    const token = mailbox.tokenFor(STAFF);

    clock.advance(30 * MINUTE_MS + 1000);
    await setPassword(token).expect(409);
    await forgot(STAFF);
    expect(mailbox.to(STAFF)).toHaveLength(3);
    clock.advance(31 * MINUTE_MS);
    await forgot(STAFF);
    expect(mailbox.to(STAFF)).toHaveLength(4);
  });

  it('BR-6: email có tài khoản, không có tài khoản, bị khóa, máy chủ thư lỗi → cùng câu trả lời', async () => {
    await createAccount(prisma, {
      email: 'locked@test.local',
      role: Role.STAFF,
      status: AccountStatus.LOCKED,
    });
    const answers = [
      await forgot(STAFF),
      await forgot('nobody@test.local'),
      await forgot('locked@test.local'),
    ];
    mailbox.broken = true;
    answers.push(await forgot(STAFF));
    expect(new Set(answers.map((res) => `${res.status} ${res.text}`))).toEqual(new Set(['204 ']));
    expect(mailbox.sent.map((mail) => mail.to.email)).toEqual([STAFF]);
    expect(await prisma.emailLog.findMany({ select: { status: true }, orderBy: { id: 'asc' } })).toEqual([
      { status: 'SENT' },
      { status: 'FAILED' },
    ]);
  });

  it('khóa sau khi đã gửi thư thì liên kết không dùng được', async () => {
    await forgot(STAFF);
    await prisma.staffUser.update({ where: { email: STAFF }, data: { status: AccountStatus.LOCKED } });
    const token = mailbox.tokenFor(STAFF);
    await post(API_ROUTES.AUTH_SET_PASSWORD_CHECK, { token }).expect(409);
    await setPassword(token).expect(409);
  });

  it('BR-7: mật khẩu từ 8 đến 128 ký tự', async () => {
    await forgot(STAFF);
    const token = mailbox.tokenFor(STAFF);
    const short = await setPassword(token, '1234567').expect(400);
    expect(short.body).toMatchObject({
      error: { details: [{ field: 'newPassword', message: 'Mật khẩu tối thiểu 8 ký tự' }] },
    });
    await setPassword(token, 'a'.repeat(129)).expect(400);
    await setPassword(token, 'a'.repeat(128)).expect(204);
  });

  it('BR-8: tự đổi mật khẩu giữ phiên đang dùng, đăng xuất phiên khác, hủy liên kết cũ, gửi thư báo', async () => {
    await forgot(STAFF);
    const token = mailbox.tokenFor(STAFF);
    const [here, elsewhere] = [await loginAs(app, STAFF), await loginAs(app, STAFF)];
    await change(here, TEST_PASSWORD).expect(204);
    await me(here).expect(200);
    await me(elsewhere).expect(401);
    await setPassword(token).expect(409);
    await settled();
    expect(mailbox.to(STAFF)).toHaveLength(2);
    await login(app, STAFF, NEW_PASSWORD).expect(200);
  });

  it('BR-9: sai mật khẩu hiện tại 5 lần thì phải chờ, lấy lại mật khẩu vẫn được và đăng nhập được ngay', async () => {
    const cookie = await loginAs(app, STAFF);
    const wrong = await change(cookie, 'sai mật khẩu').expect(400);
    expect(wrong.body).toMatchObject({
      error: { details: [{ field: 'currentPassword', message: 'Mật khẩu hiện tại không đúng' }] },
    });
    for (let i = 0; i < 4; i++) await change(cookie, 'sai mật khẩu').expect(400);
    await change(cookie, TEST_PASSWORD).expect(429);

    await forgot(STAFF);
    await setPassword(mailbox.tokenFor(STAFF)).expect(204);
    await login(app, STAFF, NEW_PASSWORD).expect(200);
  });

  it('đổi mật khẩu cần đăng nhập, mật khẩu mới phải khác mật khẩu cũ', async () => {
    await change('', TEST_PASSWORD).expect(401);
    await change(await loginAs(app, STAFF), TEST_PASSWORD, TEST_PASSWORD).expect(400);
  });
});

import type { INestApplication } from '@nestjs/common';
import {
  type AccountListItem,
  AccountStatus,
  API_ROUTES,
  apiUrl,
  type ApiRoute,
  ErrorCode,
  RECORD_VERSION_HEADER,
  Role,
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
  type TestMailbox,
} from './support/test-app.js';

const OWNER = 'owner@test.local';
const STAFF = 'staff@test.local';
const NEW = 'moi@test.local';
const HOUR_MS = 60 * 60_000;
const input = { fullName: 'Lê Thị Mới', email: NEW, role: Role.STAFF };

describe('Quản lý tài khoản (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let clock: TestClock;
  let mailbox: TestMailbox;
  let owner: string;
  let ownerId: string;
  let staffId: string;

  const post = (route: ApiRoute, id = '', body: object = {}, cookie = owner) =>
    request(httpOf(app)).post(apiUrl(route, { id })).set('Cookie', cookie).send(body);
  const patch = (id: string, body: object, cookie = owner) =>
    request(httpOf(app)).patch(apiUrl(API_ROUTES.ACCOUNT, { id })).set('Cookie', cookie).send(body);
  const setPassword = (token: string) =>
    post(API_ROUTES.AUTH_SET_PASSWORD, '', { token, newPassword: TEST_PASSWORD }, '');
  const find = async (email: string) => {
    const res = await request(httpOf(app))
      .get(apiUrl(API_ROUTES.ACCOUNTS))
      .query({ search: email })
      .set('Cookie', owner)
      .expect(200);
    return (res.body as { data: AccountListItem[] }).data[0]!;
  };

  beforeAll(async () => {
    ({ app, prisma, clock, mailbox } = await createTestApp());
  });
  beforeEach(async () => {
    clock.reset();
    mailbox.reset();
    await resetDatabase(prisma);
    ({ id: ownerId } = await createAccount(prisma, { email: OWNER, role: Role.OWNER }));
    ({ id: staffId } = await createAccount(prisma, { email: STAFF, role: Role.STAFF }));
    owner = await loginAs(app, OWNER);
  });
  afterAll(() => app.close());

  it('BR-2: thêm tài khoản → thư mời → đặt mật khẩu → đăng nhập được, không gửi thư báo đổi mật khẩu', async () => {
    const res = await post(API_ROUTES.ACCOUNTS, '', { ...input, email: ' Moi@Test.local ' }).expect(201);
    expect(res.body).toEqual({ data: { invitationSent: true } });
    expect(await find(NEW)).toMatchObject({ status: AccountStatus.INVITED, invitationSent: true });

    await login(app, NEW).expect(401);
    await setPassword(mailbox.tokenFor(NEW)).expect(204);
    await login(app, NEW).expect(200);
    expect(await find(NEW)).toMatchObject({ status: AccountStatus.ACTIVE, invitationSent: null });
    expect(mailbox.to(NEW)).toHaveLength(1);
  });

  it('BR-1: trùng email → 409 báo ở ô email, kể cả khác chữ hoa và khi gửi cùng lúc', async () => {
    const taken = await post(API_ROUTES.ACCOUNTS, '', { ...input, email: STAFF.toUpperCase() }).expect(409);
    expect(taken.body).toMatchObject({
      error: { code: ErrorCode.ACCOUNT_EMAIL_TAKEN, details: [{ field: 'email' }] },
    });
    const both = await Promise.all([1, 2].map(() => post(API_ROUTES.ACCOUNTS, '', input)));
    expect(both.map((res) => res.status).sort((a, b) => a - b)).toEqual([201, 409]);
  });

  it('BR-3, BR-4: gửi thư lỗi vẫn tạo tài khoản; gửi lại thì liên kết cũ hết tác dụng', async () => {
    mailbox.broken = true;
    const res = await post(API_ROUTES.ACCOUNTS, '', input).expect(201);
    expect(res.body).toEqual({ data: { invitationSent: false } });
    const { id, invitationSent } = await find(NEW);
    expect(invitationSent).toBe(false);

    mailbox.reset();
    await post(API_ROUTES.ACCOUNT_RESEND_INVITATION, id).expect(200);
    const first = mailbox.tokenFor(NEW);
    await post(API_ROUTES.ACCOUNT_RESEND_INVITATION, id).expect(200);
    await setPassword(first).expect(409);
    await setPassword(mailbox.tokenFor(NEW)).expect(204);
    await post(API_ROUTES.ACCOUNT_RESEND_INVITATION, id).expect(409);
  });

  it('BR-2: liên kết mời hết hạn sau 72 giờ', async () => {
    await post(API_ROUTES.ACCOUNTS, '', input).expect(201);
    const token = mailbox.tokenFor(NEW);
    clock.advance(72 * HOUR_MS - 1000);
    await post(API_ROUTES.AUTH_SET_PASSWORD_CHECK, '', { token }, '').expect(200);
    clock.advance(2000);
    await setPassword(token).expect(409);
  });

  it('sửa họ tên, vai trò; người khác vừa sửa thì báo 409', async () => {
    const { version } = await find(STAFF);
    await patch(staffId, { fullName: 'Tên mới', role: Role.OWNER })
      .set(RECORD_VERSION_HEADER, version)
      .expect(204);
    expect(await find(STAFF)).toMatchObject({ fullName: 'Tên mới', role: Role.OWNER });
    const stale = await patch(staffId, { fullName: 'Ghi đè' })
      .set(RECORD_VERSION_HEADER, version)
      .expect(409);
    expect(stale.body).toMatchObject({ error: { code: ErrorCode.STALE_VERSION } });
    await patch('0198f000-0000-7000-8000-000000000000', { fullName: 'Ai đó' }).expect(404);
  });

  it('BR-11: khóa thì phiên bị xóa, mở khóa thì phải đăng nhập lại', async () => {
    const staff = await loginAs(app, STAFF);
    const me = () => request(httpOf(app)).get(apiUrl(API_ROUTES.AUTH_ME)).set('Cookie', staff);
    await me().expect(200);
    await post(API_ROUTES.ACCOUNT_LOCK, staffId).expect(204);
    await me().expect(401);
    await login(app, STAFF).expect(401);
    await post(API_ROUTES.ACCOUNT_UNLOCK, staffId).expect(204);
    await me().expect(401);
    await login(app, STAFF).expect(200);
  });

  it('mở khóa người chưa đặt mật khẩu thì quay về chờ đặt mật khẩu', async () => {
    await post(API_ROUTES.ACCOUNTS, '', input).expect(201);
    const { id } = await find(NEW);
    await post(API_ROUTES.ACCOUNT_LOCK, id).expect(204);
    await setPassword(mailbox.tokenFor(NEW)).expect(409);
    await post(API_ROUTES.ACCOUNT_UNLOCK, id).expect(204);
    expect(await find(NEW)).toMatchObject({ status: AccountStatus.INVITED });
  });

  it('BR-12: không tự khóa, không tự đổi vai trò; đổi tên mình thì được', async () => {
    for (const res of [
      await post(API_ROUTES.ACCOUNT_LOCK, ownerId),
      await patch(ownerId, { role: Role.STAFF }),
    ]) {
      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({ error: { code: ErrorCode.ACCOUNT_SELF_CHANGE } });
    }
    await patch(ownerId, { fullName: 'Chủ quán', role: Role.OWNER }).expect(204);
  });

  it('BR-13: hai chủ quán khóa hoặc hạ vai trò nhau cùng lúc thì vẫn còn một chủ quán', async () => {
    for (let round = 0; round < 5; round++) {
      await prisma.staffUser.updateMany({ data: { role: Role.OWNER, status: AccountStatus.ACTIVE } });
      const [one, two] = [await loginAs(app, OWNER), await loginAs(app, STAFF)];
      const results = await Promise.all([
        post(API_ROUTES.ACCOUNT_LOCK, staffId, {}, one),
        round % 2
          ? patch(ownerId, { role: Role.STAFF }, two)
          : post(API_ROUTES.ACCOUNT_LOCK, ownerId, {}, two),
      ]);
      expect(results.filter((res) => res.status === 204)).toHaveLength(1);
      const active = { role: Role.OWNER, status: AccountStatus.ACTIVE };
      expect(await prisma.staffUser.count({ where: active })).toBe(1);
    }
  });

  it('BR-15: nhân viên gọi thẳng API tài khoản → 403', async () => {
    const staff = await loginAs(app, STAFF);
    await post(API_ROUTES.ACCOUNTS, '', input, staff).expect(403);
    await patch(ownerId, { fullName: 'Ai đó' }, staff).expect(403);
    await post(API_ROUTES.ACCOUNT_LOCK, ownerId, {}, staff).expect(403);
    await post(API_ROUTES.ACCOUNT_UNLOCK, ownerId, {}, staff).expect(403);
    await post(API_ROUTES.ACCOUNT_RESEND_INVITATION, ownerId, {}, staff).expect(403);
  });
});

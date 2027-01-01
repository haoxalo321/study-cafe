import type { INestApplication } from '@nestjs/common';
import {
  API_ROUTES,
  apiUrl,
  type ApiRoute,
  EmailKind,
  type EmailLogItem,
  EmailStatus,
  EmailStatusFilter,
  ErrorCode,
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
const UNKNOWN_ID = '0198f000-0000-7000-8000-000000000000';

describe('Nhật ký email (e2e, spec 05)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let clock: TestClock;
  let mailbox: TestMailbox;
  let settled: () => Promise<void>;
  let owner: string;
  let staffId: string;

  const post = (route: ApiRoute, id = '', body: object = {}, cookie = owner) =>
    request(httpOf(app)).post(apiUrl(route, { id })).set('Cookie', cookie).send(body);
  const resend = (id: string, cookie = owner) => post(API_ROUTES.EMAIL_LOG_RESEND, id, {}, cookie);
  const setPassword = (token: string) =>
    post(API_ROUTES.AUTH_SET_PASSWORD, '', { token, newPassword: TEST_PASSWORD }, '');
  const list = async (query: object = {}): Promise<EmailLogItem[]> => {
    const res = await request(httpOf(app))
      .get(apiUrl(API_ROUTES.EMAIL_LOGS))
      .query(query)
      .set('Cookie', owner)
      .expect(200);
    return (res.body as { data: EmailLogItem[] }).data;
  };
  const invite = () =>
    post(API_ROUTES.ACCOUNTS, '', { fullName: 'Lê Thị Mới', email: NEW, role: Role.STAFF }).expect(201);
  const forgot = async (email: string) => {
    await post(API_ROUTES.AUTH_FORGOT_PASSWORD, '', { email }, '').expect(204);
    await settled();
  };

  beforeAll(async () => {
    ({ app, prisma, clock, mailbox, settled } = await createTestApp());
  });
  beforeEach(async () => {
    clock.reset();
    mailbox.reset();
    await resetDatabase(prisma);
    await createAccount(prisma, { email: OWNER, role: Role.OWNER });
    ({ id: staffId } = await createAccount(prisma, { email: STAFF, role: Role.STAFF }));
    owner = await loginAs(app, OWNER);
  });
  afterAll(() => app.close());

  it('BR-1 đến BR-4: thư mời lỗi hiện lý do; gửi lại thêm dòng mới, liên kết mới dùng được', async () => {
    mailbox.broken = true;
    await invite();
    const [failed] = await list();
    expect(failed).toMatchObject({
      kind: EmailKind.INVITATION,
      status: EmailStatus.FAILED,
      error: 'máy chủ email không trả lời',
      recipient: { fullName: 'Lê Thị Mới', email: NEW },
      canResend: true,
    });

    expect((await resend(failed!.id).expect(200)).body).toEqual({ data: { sent: false } });
    mailbox.reset();
    const [second] = await list();
    expect((await resend(second!.id).expect(200)).body).toEqual({ data: { sent: true } });
    const first = mailbox.tokenFor(NEW);

    const logs = await list();
    expect(logs.map((log) => [log.status, log.canResend])).toEqual([
      [EmailStatus.SENT, true],
      [EmailStatus.FAILED, false],
      [EmailStatus.FAILED, false],
    ]);
    const old = await resend(failed!.id).expect(409);
    expect(old.body).toMatchObject({ error: { code: ErrorCode.EMAIL_NOT_RESENDABLE } });

    // Thư đã gửi được vẫn gửi lại được, liên kết trước đó hết tác dụng.
    await resend(logs[0]!.id).expect(200);
    await setPassword(first).expect(409);
    await setPassword(mailbox.tokenFor(NEW)).expect(204);
    await login(app, NEW).expect(200);
    const [done] = await list();
    expect(done!.canResend).toBe(false);
    await resend(done!.id).expect(409);
  });

  it('BR-5: gửi lại thư lấy lại mật khẩu, tính chung giới hạn mỗi giờ; tài khoản bị khóa thì không', async () => {
    await forgot(STAFF);
    for (let i = 0; i < 2; i++) await resend((await list())[0]!.id).expect(200);
    const [latest] = await list();
    const limited = await resend(latest!.id).expect(429);
    expect(limited.body).toMatchObject({ error: { code: ErrorCode.TOO_MANY_REQUESTS } });
    expect(mailbox.to(STAFF)).toHaveLength(3);

    clock.advance(60 * 60_000 + 1000);
    await post(API_ROUTES.ACCOUNT_LOCK, staffId).expect(204);
    expect((await list())[0]!.canResend).toBe(false);
    const locked = await resend(latest!.id).expect(409);
    expect(locked.body).toMatchObject({ error: { code: ErrorCode.ACCOUNT_LOCKED } });

    await post(API_ROUTES.ACCOUNT_UNLOCK, staffId).expect(204);
    await resend(latest!.id).expect(200);
    await setPassword(mailbox.tokenFor(STAFF)).expect(204);
    await settled();

    // BR-6: thư báo đổi mật khẩu vừa gửi không gửi lại được.
    const [changed] = await list({ kind: EmailKind.PASSWORD_CHANGED });
    expect(changed!.canResend).toBe(false);
    const refused = await resend(changed!.id).expect(409);
    expect(refused.body).toMatchObject({ error: { code: ErrorCode.EMAIL_NOT_RESENDABLE } });
  });

  it('tìm theo tên không dấu, lọc theo loại và kết quả; dòng cũ không thành mới nhất khi lọc', async () => {
    mailbox.broken = true;
    await invite();
    mailbox.reset();
    await resend((await list())[0]!.id).expect(200);
    await forgot(STAFF);

    expect(await list({ search: 'le thi moi' })).toHaveLength(2);
    expect(await list({ kind: EmailKind.PASSWORD_RESET })).toHaveLength(1);
    const failed = await list({ status: EmailStatus.FAILED });
    expect(failed).toHaveLength(1);
    expect(failed[0]!.canResend).toBe(false);
  });

  it('spec 10 BR-9: lọc "cần gửi lại" chỉ gồm email lỗi mới nhất của tài khoản còn nhận được loại đó', async () => {
    const needed = async () =>
      (await list({ status: EmailStatusFilter.NEEDS_RESEND })).map(({ kind, canResend }) => [
        kind,
        canResend,
      ]);
    mailbox.broken = true;
    await invite();
    await resend((await list())[0]!.id).expect(200);
    await forgot(STAFF);
    expect(await needed()).toEqual([
      [EmailKind.PASSWORD_RESET, true],
      [EmailKind.INVITATION, true],
    ]);
    expect(await list({ status: EmailStatusFilter.NEEDS_RESEND, search: 'le thi moi' })).toHaveLength(1);

    await post(API_ROUTES.ACCOUNT_LOCK, staffId).expect(204);
    expect(await needed()).toEqual([[EmailKind.INVITATION, true]]);
    mailbox.reset();
    const [invitation] = await list({ kind: EmailKind.INVITATION });
    await resend(invitation!.id).expect(200);
    expect(await needed()).toEqual([]);
  });

  it('nhân viên bị từ chối; dòng không tồn tại → 404', async () => {
    const staff = await loginAs(app, STAFF);
    await request(httpOf(app)).get(apiUrl(API_ROUTES.EMAIL_LOGS)).set('Cookie', staff).expect(403);
    await resend(UNKNOWN_ID, staff).expect(403);
    await resend(UNKNOWN_ID).expect(404);
  });
});

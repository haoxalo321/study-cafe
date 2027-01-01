import type { INestApplication } from '@nestjs/common';
import { API_ROUTES, apiUrl, LOCALE, LOCALE_COOKIE, LOCALE_FROM_ACCOUNT_COOKIE, Role } from '@cafe/shared';
import request from 'supertest';
import type { PrismaService } from '../src/core/database/prisma.service.js';
import { cookieHeader, httpOf, loginAs } from './support/http.js';
import {
  createAccount,
  createTestApp,
  resetDatabase,
  TEST_PASSWORD,
  type TestMailbox,
} from './support/test-app.js';

const EMAIL = 'owner@test.local';
const ENGLISH = `${LOCALE_COOKIE}=${LOCALE.EN}`;

describe('Ngôn ngữ (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let mailbox: TestMailbox;
  let settled: () => Promise<void>;

  const loginWith = (cookie: string, password = TEST_PASSWORD) =>
    request(httpOf(app))
      .post(apiUrl(API_ROUTES.AUTH_LOGIN))
      .set('Cookie', cookie)
      .send({ email: EMAIL, password });
  const savedLocale = async () =>
    (await prisma.staffUser.findFirstOrThrow({ where: { email: EMAIL } })).locale;
  const forgot = async (cookie: string) => {
    await request(httpOf(app))
      .post(apiUrl(API_ROUTES.AUTH_FORGOT_PASSWORD))
      .set('Cookie', cookie)
      .send({ email: EMAIL })
      .expect(204);
    await settled();
    return mailbox.to(EMAIL).at(-1)?.subject;
  };

  beforeAll(async () => {
    ({ app, prisma, mailbox, settled } = await createTestApp());
  });
  beforeEach(async () => {
    mailbox.reset();
    await resetDatabase(prisma);
  });
  afterAll(() => app.close());

  it('lỗi trả về theo ngôn ngữ đang chọn, kể cả lỗi ở từng ô', async () => {
    await createAccount(prisma, { email: EMAIL, role: Role.OWNER });
    const messageOf = (res: request.Response) => (res.body as { error: { message: string } }).error.message;
    expect(messageOf(await loginWith(ENGLISH, 'sai'))).toBe('Incorrect email or password');
    expect(messageOf(await loginWith('', 'sai'))).toBe('Email hoặc mật khẩu không đúng');
    expect(JSON.stringify((await loginWith(ENGLISH, '')).body)).toContain('Please enter your password');
  });

  it('tài khoản chưa chọn nhận ngôn ngữ trên trình duyệt ở lần đăng nhập đầu, lần sau dùng ngôn ngữ đã lưu', async () => {
    await createAccount(prisma, { email: EMAIL, role: Role.OWNER });
    await loginWith(ENGLISH).expect(200);
    expect(await savedLocale()).toBe(LOCALE.EN);

    const res = await loginWith(`${LOCALE_COOKIE}=${LOCALE.VI}`).expect(200);
    expect(await savedLocale()).toBe(LOCALE.EN);
    expect(cookieHeader(res)).toContain(ENGLISH);
  });

  it('ngôn ngữ còn lại từ tài khoản khác không gán cho tài khoản này', async () => {
    await createAccount(prisma, { email: EMAIL, role: Role.OWNER });
    const res = await loginWith(`${ENGLISH}; ${LOCALE_FROM_ACCOUNT_COOKIE}=1`).expect(200);
    expect(await savedLocale()).toBeNull();
    expect(cookieHeader(res)).toContain(`${LOCALE_COOKIE}=;`);
  });

  it('đổi ngôn ngữ → lưu vào tài khoản, không đổi giờ sửa; ngôn ngữ lạ bị từ chối', async () => {
    const { updatedAt } = await createAccount(prisma, { email: EMAIL, role: Role.STAFF });
    const cookie = await loginAs(app, EMAIL);
    const change = (locale: string) =>
      request(httpOf(app)).patch(apiUrl(API_ROUTES.AUTH_LOCALE)).set('Cookie', cookie).send({ locale });
    await change(LOCALE.EN).expect(204);
    expect(await prisma.staffUser.findFirst()).toMatchObject({ locale: LOCALE.EN, updatedAt });
    await change('fr').expect(400);
  });

  it('thư theo ngôn ngữ của người nhận; chưa chọn thì theo trang đang mở', async () => {
    const { id } = await createAccount(prisma, { email: EMAIL, role: Role.STAFF });
    expect(await forgot(ENGLISH)).toBe('Reset your password');
    await prisma.staffUser.update({ where: { id }, data: { locale: LOCALE.VI } });
    expect(await forgot(ENGLISH)).toBe('Đặt lại mật khẩu của bạn');
    expect(mailbox.to(EMAIL).at(-1)?.html).toContain('lang="vi"');
  });
});

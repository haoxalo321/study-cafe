import type { INestApplication } from '@nestjs/common';
import { type AccountListItem, AccountStatus, API_ROUTES, apiUrl, ErrorCode, Role } from '@cafe/shared';
import request from 'supertest';
import type { PrismaService } from '../src/core/database/prisma.service.js';
import { httpOf, loginAs } from './support/http.js';
import { createAccount, createTestApp, resetDatabase } from './support/test-app.js';

const OWNER = 'owner@test.local';
const STAFF = 'staff@test.local';

describe('Danh sách tài khoản (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let owner: string;

  const get = (route: typeof API_ROUTES.ACCOUNTS | typeof API_ROUTES.ACCOUNT_COUNTS, query: object = {}) =>
    request(httpOf(app)).get(apiUrl(route)).query(query).set('Cookie', owner);
  const names = async (query: object) => {
    const res = await get(API_ROUTES.ACCOUNTS, query).expect(200);
    return (res.body as { data: AccountListItem[] }).data.map((item) => item.fullName);
  };

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    await resetDatabase(prisma);
    await createAccount(prisma, { email: OWNER, role: Role.OWNER, fullName: 'Trần Thị Ánh' });
    await createAccount(prisma, { email: STAFF, role: Role.STAFF, fullName: 'Nguyễn Văn Đạt' });
    await createAccount(prisma, {
      email: 'moi@test.local',
      role: Role.STAFF,
      fullName: 'Lê 100%',
      status: AccountStatus.INVITED,
    });
    owner = await loginAs(app, OWNER);
  });
  afterAll(() => app.close());

  it('thiếu quyền → 403, chưa đăng nhập → 401', async () => {
    const res = await request(httpOf(app))
      .get(apiUrl(API_ROUTES.ACCOUNTS))
      .set('Cookie', await loginAs(app, STAFF))
      .expect(403);
    expect(res.body).toMatchObject({ error: { code: ErrorCode.AUTH_FORBIDDEN } });
    await request(httpOf(app)).get(apiUrl(API_ROUTES.ACCOUNTS)).expect(401);
  });

  it('tìm theo tên không dấu hoặc email, lọc theo vai trò và trạng thái, sắp xếp', async () => {
    expect(await names({ search: 'nguyen  van dat' })).toEqual(['Nguyễn Văn Đạt']);
    expect(await names({ search: 'OWNER@' })).toEqual(['Trần Thị Ánh']);
    expect(await names({ search: '%' })).toEqual(['Lê 100%']);
    expect(await names({ role: Role.STAFF, status: AccountStatus.INVITED })).toEqual(['Lê 100%']);
    expect(await names({ sort: 'createdAt:asc' })).toEqual(['Trần Thị Ánh', 'Nguyễn Văn Đạt', 'Lê 100%']);
  });

  it('phân trang, đếm theo trạng thái, không lộ bản băm mật khẩu', async () => {
    const page = await get(API_ROUTES.ACCOUNTS, { page: 2, pageSize: 2 }).expect(200);
    expect(page.body).toMatchObject({ meta: { page: 2, pageSize: 2, total: 3 } });
    expect((page.body as { data: unknown[] }).data).toHaveLength(1);
    expect(JSON.stringify(page.body)).not.toMatch(/password|argon2/i);

    const counts = await get(API_ROUTES.ACCOUNT_COUNTS, { role: Role.STAFF }).expect(200);
    expect(counts.body).toEqual({ data: { total: 2, by: { INVITED: 1, ACTIVE: 1, LOCKED: 0 } } });
  });

  it('tham số sai → 400, câu lỗi tiếng Việt', async () => {
    const res = await get(API_ROUTES.ACCOUNTS, { sort: 'passwordHash:asc' }).expect(400);
    expect(res.body).toMatchObject({
      error: { details: [{ field: 'sort', message: 'Kiểu sắp xếp không hợp lệ' }] },
    });
  });
});

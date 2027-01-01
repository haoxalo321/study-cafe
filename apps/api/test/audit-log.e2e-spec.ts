import type { INestApplication } from '@nestjs/common';
import {
  AccountStatus,
  API_ROUTES,
  apiUrl,
  AuditAction,
  AuditActorKind,
  AuditEntity,
  AUDIT_ENTITIES,
  type AuditLogItem,
  Role,
} from '@cafe/shared';
import request from 'supertest';
import webText from '../../web/messages/vi/audit-log.json' with { type: 'json' };
import type { PrismaService } from '../src/core/database/prisma.service.js';
import { httpOf, loginAs } from './support/http.js';
import {
  createAccount,
  createTestApp,
  resetDatabase,
  TEST_PASSWORD,
  type TestMailbox,
} from './support/test-app.js';

const OWNER = 'owner@test.local';
const STAFF = 'staff@test.local';

/** Bảng không ghi nhật ký thay đổi, kèm lý do. Bảng mới: gọi `enable_audit` trong migration, hoặc thêm vào đây. */
const NOT_AUDITED: Record<string, string> = {
  sessions: 'Phiên đăng nhập, xem ở nhật ký bảo mật',
  login_attempts: 'Bộ đếm để giới hạn đăng nhập sai',
  password_tokens: 'Mã trong liên kết email, xem ở nhật ký bảo mật',
  email_logs: 'Bản thân là nhật ký',
  audit_logs: 'Bản thân là nhật ký',
  security_events: 'Bản thân là nhật ký',
  booking_seats: 'Chỗ của lượt giữ, chỉ có mã nên đọc không hiểu. Xem chỗ hiện tại ngay trên lượt giữ',
  idempotency_keys: 'Dữ liệu kỹ thuật, giữ một ngày',
};

describe('Nhật ký thay đổi (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let mailbox: TestMailbox;
  let owner: string;
  let staffId: string;

  const list = async (query: object = {}): Promise<AuditLogItem[]> => {
    const res = await request(httpOf(app))
      .get(apiUrl(API_ROUTES.AUDIT_LOGS))
      .query(query)
      .set('Cookie', owner)
      .expect(200);
    return (res.body as { data: AuditLogItem[] }).data;
  };
  const rename = (fullName: string, role: Role = Role.STAFF) =>
    request(httpOf(app))
      .patch(apiUrl(API_ROUTES.ACCOUNT, { id: staffId }))
      .set('Cookie', owner)
      .send({ fullName, role });

  beforeAll(async () => {
    ({ app, prisma, mailbox } = await createTestApp());
  });
  beforeEach(async () => {
    mailbox.reset();
    await resetDatabase(prisma);
    await createAccount(prisma, { email: OWNER, fullName: 'Chủ Quán', role: Role.OWNER });
    const staff = await createAccount(prisma, { email: STAFF, fullName: 'Lê Nhân Viên', role: Role.STAFF });
    staffId = staff.id;
    owner = await loginAs(app, OWNER);
  });
  afterAll(() => app.close());

  it('bảng nào cũng được ghi nhật ký hoặc có lý do không ghi; bảng được ghi đều xem được', async () => {
    const rows = await prisma.$queryRaw<{ name: string; audited: boolean }[]>`
      SELECT c.relname AS name, EXISTS (SELECT 1 FROM pg_trigger t WHERE t.tgrelid = c.oid AND t.tgname = 'audit') AS audited
        FROM pg_class c
       WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r' AND c.relname <> '_prisma_migrations'`;
    const audited = rows.filter((row) => row.audited).map((row) => row.name);
    expect(audited.toSorted((a, b) => a.localeCompare(b))).toEqual(
      AUDIT_ENTITIES.toSorted((a, b) => a.localeCompare(b)),
    );
    expect(rows.filter((row) => !row.audited && !NOT_AUDITED[row.name])).toEqual([]);
  });

  it('cột nào của bảng được ghi cũng có tên hiển thị trên web', async () => {
    const columns = await prisma.$queryRaw<{ name: string }[]>`
      SELECT DISTINCT a.attname AS name FROM pg_attribute a JOIN pg_trigger t ON t.tgrelid = a.attrelid AND t.tgname = 'audit'
       WHERE a.attnum > 0 AND NOT a.attisdropped AND a.attname NOT LIKE '%\\_hash'
         AND a.attname NOT IN ('id', 'created_at', 'updated_at', 'locale')`;
    expect(columns.map((c) => c.name).filter((name) => !(name in webText.field))).toEqual([]);
    expect(AUDIT_ENTITIES.filter((entity) => !(entity in webText.entity))).toEqual([]);
  });

  it('sửa qua API → ghi người làm, vai trò, mã request, giá trị cũ và mới', async () => {
    await rename('Lê Văn Mới', Role.OWNER).expect(204);
    const [log] = await list();
    expect(log).toMatchObject({
      action: AuditAction.UPDATED,
      entity: AuditEntity.ACCOUNT,
      recordId: staffId,
      label: 'Lê Văn Mới',
      actor: { email: OWNER, role: Role.OWNER },
      changes: [
        { field: 'full_name', hidden: false, from: 'Lê Nhân Viên', to: 'Lê Văn Mới' },
        { field: 'role', hidden: false, from: Role.STAFF, to: Role.OWNER },
      ],
    });
    expect(log?.requestId).toMatch(/^[0-9a-f]{12}$/);
    const detail = await request(httpOf(app))
      .get(apiUrl(API_ROUTES.AUDIT_LOG, { id: log!.id }))
      .set('Cookie', owner)
      .expect(200);
    expect(detail.body).toEqual({ data: log });
  });

  it('email: chỉ ghi là đã đổi; mật khẩu, ngôn ngữ: không có dòng nào', async () => {
    await prisma.staffUser.update({ where: { id: staffId }, data: { email: 'khac@test.local' } });
    expect((await list({ recordId: staffId }))[0]?.changes).toEqual([
      { field: 'email', hidden: true, from: null, to: null },
    ]);
    const before = await prisma.auditLog.count();
    await prisma.staffUser.update({ where: { id: staffId }, data: { passwordHash: 'khac', locale: 'en' } });
    expect(await prisma.auditLog.count()).toBe(before);
    expect(JSON.stringify(await prisma.auditLog.findMany())).not.toMatch(/argon2|khac@test/);
  });

  it('thao tác bị từ chối → không có dòng nào', async () => {
    const before = await prisma.auditLog.count();
    await rename('').expect(400);
    await request(httpOf(app))
      .post(apiUrl(API_ROUTES.ACCOUNTS))
      .set('Cookie', owner)
      .send({ fullName: 'Trùng', email: STAFF, role: Role.STAFF })
      .expect(409);
    expect(await prisma.auditLog.count()).toBe(before);
  });

  it('đặt mật khẩu bằng liên kết: người làm là chủ tài khoản, dù chưa đăng nhập', async () => {
    await request(httpOf(app))
      .post(apiUrl(API_ROUTES.ACCOUNTS))
      .set('Cookie', owner)
      .send({ fullName: 'Người Mới', email: 'moi@test.local', role: Role.STAFF })
      .expect(201);
    await request(httpOf(app))
      .post(apiUrl(API_ROUTES.AUTH_SET_PASSWORD))
      .send({ token: mailbox.tokenFor('moi@test.local'), newPassword: TEST_PASSWORD })
      .expect(204);
    const [activated, created] = await list({ search: 'nguoi moi' });
    expect(activated).toMatchObject({
      actor: { email: 'moi@test.local' },
      changes: [{ field: 'status', from: AccountStatus.INVITED, to: AccountStatus.ACTIVE }],
    });
    expect(created).toMatchObject({ action: AuditAction.CREATED, actor: { email: OWNER } });
  });

  it('lọc theo người làm, việc, ngày', async () => {
    await rename('Lê Văn Mới').expect(204);
    expect(await list({ actor: AuditActorKind.PERSON })).toHaveLength(1);
    expect(await list({ actor: AuditActorKind.SYSTEM, action: AuditAction.CREATED })).toHaveLength(2);
    expect(await list({ to: '2020-01-01' })).toEqual([]);
    expect(await list({ search: '%' })).toEqual([]);
  });

  it('không sửa, xóa được nhật ký mới, kể cả bằng SQL; xóa tài khoản thì dòng cũ vẫn còn', async () => {
    await rename('Lê Văn Mới').expect(204);
    await expect(prisma.auditLog.deleteMany()).rejects.toThrow('12 tháng');
    await expect(prisma.auditLog.updateMany({ data: { label: 'khác' } })).rejects.toThrow('12 tháng');
    const before = await prisma.auditLog.count();
    await prisma.staffUser.deleteMany({ where: { email: OWNER } });
    // Thêm một dòng "đã xóa" của chính tài khoản đó.
    expect(await prisma.auditLog.count()).toBe(before + 1);
    expect(await prisma.auditLog.count({ where: { actorId: { not: null } } })).toBe(0);
  });
});

import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import {
  API_ROUTES,
  type ApiRoute,
  apiUrl,
  ErrorCode,
  type ExtraItemRow,
  PRICE_MAX,
  RECORD_VERSION_HEADER,
  Role,
  type TicketTypeItem,
} from '@cafe/shared';
import request from 'supertest';
import type { PrismaService } from '../src/core/database/prisma.service.js';
import { httpOf, loginAs } from './support/http.js';
import { createAccount, createTestApp, resetDatabase } from './support/test-app.js';

const OWNER = 'owner@test.local';
const STAFF = 'staff@test.local';
const COMBO = {
  name: 'Combo 1',
  description: 'Nescafé, Trà Cozy',
  price: 25_000,
  durationMinutes: 240,
  drinkCount: 1,
};

type Method = 'get' | 'post' | 'patch';

describe('Bảng giá (e2e, spec 03)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let owner: string;
  let staff: string;

  const call = (method: Method, route: ApiRoute, { id = '', cookie = owner } = {}) =>
    request(httpOf(app))[method](apiUrl(route, { id })).set('Cookie', cookie);
  const combos = async (cookie = owner) =>
    ((await call('get', API_ROUTES.TICKET_TYPES, { cookie }).expect(200)).body as { data: TicketTypeItem[] })
      .data;
  const extras = async (cookie = owner) =>
    ((await call('get', API_ROUTES.EXTRA_ITEMS, { cookie }).expect(200)).body as { data: ExtraItemRow[] })
      .data;
  const addCombo = (input: object = {}) => call('post', API_ROUTES.TICKET_TYPES).send({ ...COMBO, ...input });
  const addExtra = (name: string, price = 10_000) =>
    call('post', API_ROUTES.EXTRA_ITEMS).send({ name, price });
  const edit = (route: ApiRoute, { id, version }: { id: string; version: string }, body: object) =>
    call('patch', route, { id }).set(RECORD_VERSION_HEADER, version).send(body);

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
  });
  beforeEach(async () => {
    await resetDatabase(prisma);
    await createAccount(prisma, { email: OWNER, role: Role.OWNER });
    await createAccount(prisma, { email: STAFF, role: Role.STAFF });
    [owner, staff] = await Promise.all([loginAs(app, OWNER), loginAs(app, STAFF)]);
  });
  afterAll(() => app.close());

  it('nhân viên xem được, gọi thẳng API để sửa thì 403', async () => {
    await addCombo().expect(204);
    await addExtra('Bento').expect(204);
    expect(await combos(staff)).toMatchObject([{ ...COMBO, stopped: false }]);
    expect(await extras(staff)).toMatchObject([{ name: 'Bento', price: 10_000 }]);
    const id = randomUUID();
    const forbidden: [Method, ApiRoute][] = [
      ['post', API_ROUTES.TICKET_TYPES],
      ['patch', API_ROUTES.TICKET_TYPE],
      ['post', API_ROUTES.TICKET_TYPE_STOP],
      ['post', API_ROUTES.TICKET_TYPE_RESUME],
      ['post', API_ROUTES.EXTRA_ITEMS],
      ['patch', API_ROUTES.EXTRA_ITEM],
      ['post', API_ROUTES.EXTRA_ITEM_STOP],
      ['post', API_ROUTES.EXTRA_ITEM_RESUME],
    ];
    for (const [method, route] of forbidden)
      await call(method, route, { id, cookie: staff }).send({ price: 1 }).expect(403);
  });

  it('BR-1: trùng tên, khác chữ hoa → 409 ở ô tên, kể cả khi mục kia đã ngừng bán', async () => {
    await addExtra('Bánh cua').expect(204);
    await addExtra('Bento').expect(204);
    const [crab, bento] = (await extras()) as [ExtraItemRow, ExtraItemRow];
    await call('post', API_ROUTES.EXTRA_ITEM_STOP, { id: crab.id }).expect(204);
    const taken = { error: { code: ErrorCode.PRICE_NAME_TAKEN, details: [{ field: 'name' }] } };
    expect((await addExtra('BÁNH CUA').expect(409)).body).toMatchObject(taken);
    const renamed = await edit(API_ROUTES.EXTRA_ITEM, bento, { name: 'bánh cua' }).expect(409);
    expect(renamed.body).toMatchObject(taken);
    // Hai danh sách độc lập.
    await addCombo({ name: 'Bánh cua' }).expect(204);
  });

  it('BR-2, BR-3: giá, thời gian, số nước ngoài giới hạn → 400; giới hạn thì nhận', async () => {
    for (const price of [-1, 1.5, PRICE_MAX + 1, null]) await addCombo({ price }).expect(400);
    for (const durationMinutes of [29, 1441]) await addCombo({ durationMinutes }).expect(400);
    await addCombo({ drinkCount: 6 }).expect(400);
    await addCombo({ description: 'x'.repeat(201) }).expect(400);
    await addCombo({ price: 0, durationMinutes: 30, drinkCount: 0, description: null }).expect(204);
    await addCombo({ name: 'Cả ngày', price: PRICE_MAX, durationMinutes: 1440, drinkCount: 5 }).expect(204);
  });

  it('BR-4, BR-5: xếp theo giá hoặc tên; mục ngừng bán xuống cuối, nhân viên không thấy, bán lại được', async () => {
    await addCombo({ name: 'Combo 2', price: 30_000 }).expect(204);
    await addCombo().expect(204);
    for (const name of ['Nui sấy', 'Bento', 'Mì ly', 'Bánh cua']) await addExtra(name).expect(204);
    expect((await combos()).map(({ name }) => name)).toEqual(['Combo 1', 'Combo 2']);
    const bento = (await extras()).find(({ name }) => name === 'Bento');
    await call('post', API_ROUTES.EXTRA_ITEM_STOP, { id: bento!.id }).expect(204);
    expect((await extras()).map(({ name, stopped }) => [name, stopped])).toEqual([
      ['Bánh cua', false],
      ['Mì ly', false],
      ['Nui sấy', false],
      ['Bento', true],
    ]);
    expect((await extras(staff)).map(({ name }) => name)).toEqual(['Bánh cua', 'Mì ly', 'Nui sấy']);
    await call('post', API_ROUTES.EXTRA_ITEM_RESUME, { id: bento!.id }).expect(204);
    expect((await extras(staff)).map(({ name }) => name)).toEqual(['Bánh cua', 'Bento', 'Mì ly', 'Nui sấy']);
  });

  it('BR-7: người lưu sau bị báo đã có thay đổi, không ghi đè', async () => {
    await addCombo().expect(204);
    const [seen] = await combos();
    await edit(API_ROUTES.TICKET_TYPE, seen!, { price: 28_000 }).expect(204);
    const stale = await edit(API_ROUTES.TICKET_TYPE, seen!, { price: 20_000 }).expect(409);
    expect(stale.body).toMatchObject({ error: { code: ErrorCode.STALE_VERSION } });
    expect((await combos())[0]).toMatchObject({ ...COMBO, price: 28_000 });
  });

  it('BR-8: nhật ký ghi người đổi, giá cũ và giá mới của cả hai danh sách', async () => {
    await addCombo().expect(204);
    await addExtra('Bento').expect(204);
    const [[combo], [bento]] = await Promise.all([combos(), extras()]);
    await edit(API_ROUTES.TICKET_TYPE, combo!, { price: 28_000 }).expect(204);
    await edit(API_ROUTES.EXTRA_ITEM, bento!, { price: 12_000 }).expect(204);
    const logs = await prisma.auditLog.findMany({
      where: { action: 'UPDATED' },
      orderBy: { id: 'asc' },
      include: { actor: true },
    });
    expect(logs).toMatchObject([
      { entity: 'ticket_types', changes: { price: [25_000, 28_000] }, actor: { email: OWNER } },
      { entity: 'extra_items', changes: { price: [10_000, 12_000] }, actor: { email: OWNER } },
    ]);
  });

  it('mục không có thật → 404', async () => {
    const id = randomUUID();
    await call('post', API_ROUTES.TICKET_TYPE_STOP, { id }).expect(404);
    await call('post', API_ROUTES.EXTRA_ITEM_RESUME, { id }).expect(404);
    await call('patch', API_ROUTES.EXTRA_ITEM, { id }).send({ price: 1 }).expect(404);
  });
});

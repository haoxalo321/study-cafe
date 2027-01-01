import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import {
  API_ROUTES,
  type ApiRoute,
  apiUrl,
  AuditEntity,
  ErrorCode,
  type FloorPlanData,
  RECORD_VERSION_HEADER,
  Role,
  type SaveFloorPlanInput,
  type SeatRow,
  SeatShape,
} from '@cafe/shared';
import request from 'supertest';
import type { PrismaService } from '../src/core/database/prisma.service.js';
import { httpOf, loginAs } from './support/http.js';
import { createAccount, createTestApp, resetDatabase } from './support/test-app.js';

const OWNER = 'owner@test.local';
const STAFF = 'staff@test.local';

type Method = 'get' | 'post' | 'patch' | 'put';

describe('Sơ đồ quán (e2e, spec 06)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let owner: string;
  let staff: string;

  const call = (method: Method, route: ApiRoute, { id = '', cookie = owner } = {}) =>
    request(httpOf(app))[method](apiUrl(route, { id })).set('Cookie', cookie);
  const load = async (cookie = owner) =>
    ((await call('get', API_ROUTES.FLOOR_PLAN, { cookie }).expect(200)).body as { data: FloorPlanData }).data;
  const createSample = () => call('post', API_ROUTES.FLOOR_PLAN_SAMPLE);
  const save = (input: Partial<SaveFloorPlanInput>) =>
    call('put', API_ROUTES.FLOOR_PLAN_SEATS).send({ seats: [], retired: [], labels: [], ...input });
  const draft = (seat: SeatRow, more: Partial<SeatRow> = {}) => ({ ...seat, ...more });
  const seatOf = (plan: FloorPlanData, number: number) => plan.seats.find((seat) => seat.number === number)!;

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

  it('sơ đồ mẫu: 60 chỗ, khu xếp theo số chỗ, tạo lần hai hoặc nhấn hai lần cùng lúc thì chỉ có một bộ', async () => {
    const both = await Promise.all([createSample(), createSample()]);
    expect(both.map(({ status }) => status).sort((a, b) => a - b)).toEqual([204, 409]);
    await createSample().expect(409);
    const plan = await load();
    expect(plan.seats).toHaveLength(60);
    expect(plan.zones.map(({ name }) => name).slice(0, 3)).toEqual(['Dãy hông', 'Mặt tiền', 'Bàn dài']);
    expect(seatOf(plan, 10).rightSeatId).toBe(seatOf(plan, 11).id);
  });

  it('nhân viên xem và tạm ngưng được, gọi thẳng API để sửa thì 403', async () => {
    await createSample().expect(204);
    const id = (await load(staff)).seats[0]!.id;
    await call('post', API_ROUTES.SEAT_PAUSE, { id, cookie: staff }).send({ reason: 'Hỏng đèn' }).expect(204);
    await call('post', API_ROUTES.SEAT_RESUME, { id, cookie: staff }).expect(204);
    const forbidden: [Method, ApiRoute][] = [
      ['post', API_ROUTES.FLOOR_PLAN_SAMPLE],
      ['put', API_ROUTES.FLOOR_PLAN_SEATS],
      ['post', API_ROUTES.ZONES],
      ['patch', API_ROUTES.ZONE],
      ['post', API_ROUTES.SEAT_TYPES],
      ['patch', API_ROUTES.SEAT_TYPE],
    ];
    for (const [method, route] of forbidden)
      await call(method, route, { id, cookie: staff }).send({}).expect(403);
  });

  it('một lần lưu: di chuyển, đổi số cho nhau, thêm chỗ mới, ngưng dùng, dời tên khu', async () => {
    await createSample().expect(204);
    const before = await load();
    const [one, two, three, last] = [1, 2, 3, 60].map((number) => seatOf(before, number)) as SeatRow[];
    const zone = before.zones[0]!;
    const added = randomUUID();
    await save({
      seats: [
        draft(one!, { number: 2, x: 1100, rightSeatId: added }),
        draft(two!, { number: 1, rightSeatId: null }),
        { ...draft(three!), id: added, version: null, number: 61, y: 190, rightSeatId: null },
      ],
      retired: [{ id: last!.id, version: last!.version }],
      labels: [{ id: zone.id, version: zone.version, labelX: 1000, labelY: 180 }],
    }).expect(204);
    const after = await load();
    expect(seatOf(after, 2)).toMatchObject({ id: one!.id, x: 1100, rightSeatId: added });
    expect(seatOf(after, 1).id).toBe(two!.id);
    expect(seatOf(after, 61).id).toBe(added);
    expect(after.seats).toHaveLength(60);
    expect(after.retiredSeats).toMatchObject([{ number: 60 }]);
    expect((await load(staff)).retiredSeats).toEqual([]);
    expect(after.zones[0]).toMatchObject({ labelX: 1000, labelY: 180 });

    // BR-2: số của chỗ đã ngưng dùng không cấp cho chỗ khác. Chỗ đó thì dùng lại được.
    const taken = await save({ seats: [draft(seatOf(after, 61), { number: 60 })] }).expect(409);
    expect(taken.body).toMatchObject({ error: { code: ErrorCode.SEAT_NUMBER_TAKEN } });
    await save({ seats: [draft(after.retiredSeats[0]!)] }).expect(204);
    expect(seatOf(await load(), 60).id).toBe(last!.id);
  });

  it('hai chủ quán cùng chỉnh: sửa cùng một chỗ thì người sau bị từ chối và không có gì được lưu', async () => {
    await createSample().expect(204);
    const seen = await load();
    const [one, two] = [seatOf(seen, 1), seatOf(seen, 2)];
    const results = await Promise.all([
      save({ seats: [draft(one, { x: 1000 })] }),
      save({ seats: [draft(one, { x: 1200 }), draft(two, { x: 1210 })] }),
    ]);
    expect(results.map(({ status }) => status).sort((a, b) => a - b)).toEqual([204, 409]);
    const saved = await load();
    const firstWon = results[0]!.status === 204;
    expect(seatOf(saved, 1).x).toBe(firstWon ? 1000 : 1200);
    expect(seatOf(saved, 2).x).toBe(firstWon ? two.x : 1210);
    // Hai người sửa hai chỗ khác nhau thì cả hai đều lưu được.
    const both = await Promise.all([
      save({ seats: [draft(seatOf(saved, 20), { x: 5 })] }),
      save({ seats: [draft(seatOf(saved, 21), { x: 6 })] }),
    ]);
    expect(both.map(({ status }) => status)).toEqual([204, 204]);
  });

  it('tạm ngưng phải có lý do, chỗ vẫn hiển thị; chỗ đã ngưng dùng thì 404', async () => {
    await createSample().expect(204);
    const [seat, other] = (await load()).seats as [SeatRow, SeatRow];
    await call('post', API_ROUTES.SEAT_PAUSE, { id: seat.id }).send({ reason: ' ' }).expect(400);
    await call('post', API_ROUTES.SEAT_PAUSE, { id: seat.id }).send({ reason: 'Hỏng đèn' }).expect(204);
    const paused = seatOf(await load(staff), seat.number);
    expect(paused.pauseReason).toBe('Hỏng đèn');
    // Chỉnh vị trí không làm mất trạng thái tạm ngưng.
    await save({ seats: [draft(paused, { x: 999 })] }).expect(204);
    expect(seatOf(await load(), seat.number)).toMatchObject({ x: 999, pauseReason: 'Hỏng đèn' });
    await call('post', API_ROUTES.SEAT_RESUME, { id: seat.id }).expect(204);
    expect(seatOf(await load(), seat.number).pauseReason).toBeNull();

    await save({ retired: [{ id: other.id, version: other.version }] }).expect(204);
    await call('post', API_ROUTES.SEAT_PAUSE, { id: other.id }).send({ reason: 'Hỏng' }).expect(404);
    await call('post', API_ROUTES.SEAT_RESUME, { id: randomUUID() }).expect(404);
  });

  it('khu và loại chỗ: thêm, đổi tên, trùng tên khác chữ hoa → 409 ở ô tên', async () => {
    await call('post', API_ROUTES.ZONES).send({ name: 'Ban công' }).expect(204);
    await call('post', API_ROUTES.ZONES).send({ name: 'Sân sau' }).expect(204);
    const taken = await call('post', API_ROUTES.ZONES).send({ name: 'BAN CÔNG' }).expect(409);
    expect(taken.body).toMatchObject({
      error: { code: ErrorCode.ZONE_NAME_TAKEN, details: [{ field: 'name' }] },
    });
    const type = { name: 'Ghế lười', capacity: 2, shape: SeatShape.CHAIR };
    await call('post', API_ROUTES.SEAT_TYPES).send(type).expect(204);
    await call('post', API_ROUTES.SEAT_TYPES)
      .send({ ...type, name: 'Ghế xoay', capacity: 11 })
      .expect(400);
    const plan = await load();
    const [zone, seatType] = [plan.zones[0]!, plan.seatTypes[0]!];
    await call('patch', API_ROUTES.SEAT_TYPE, { id: seatType.id })
      .set(RECORD_VERSION_HEADER, seatType.version)
      .send({ ...type, capacity: 3 })
      .expect(204);
    const rename = (name: string) =>
      call('patch', API_ROUTES.ZONE, { id: zone.id }).set(RECORD_VERSION_HEADER, zone.version).send({ name });
    await rename('Ban công lớn').expect(204);
    await rename('Ban công nhỏ').expect(409);
    const after = await load();
    expect(after.zones.map(({ name }) => name)).toEqual(['Ban công lớn', 'Sân sau']);
    expect(after.seatTypes).toMatchObject([{ name: 'Ghế lười', capacity: 3 }]);
  });

  it('BR-8: nhật ký ghi số chỗ và người sửa, không ghi lý do tạm ngưng', async () => {
    await createSample().expect(204);
    const seat = seatOf(await load(), 12);
    await call('post', API_ROUTES.SEAT_PAUSE, { id: seat.id })
      .send({ reason: 'Khách làm đổ nước' })
      .expect(204);
    const logs = await prisma.auditLog.findMany({
      where: { recordId: seat.id },
      orderBy: { createdAt: 'desc' },
      include: { actor: true },
    });
    expect(logs[0]).toMatchObject({ entity: AuditEntity.SEAT, label: '12', actor: { email: OWNER } });
    expect(JSON.stringify(logs)).not.toContain('đổ nước');
  });

  it('lưu 200 chỗ một lần', async () => {
    await createSample().expect(204);
    const plan = await load();
    const base = seatOf(plan, 1);
    const seats = Array.from({ length: 200 }, (_, index) => ({
      ...draft(base),
      id: randomUUID(),
      version: null,
      number: 100 + index,
      rightSeatId: null,
      x: (index % 40) * 40,
      y: Math.floor(index / 40) * 40,
    }));
    await save({ seats }).expect(204);
    expect((await load()).seats).toHaveLength(260);
  });
});

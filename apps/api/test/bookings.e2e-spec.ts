import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import {
  addDays,
  API_ROUTES,
  type ApiError,
  type ApiRoute,
  apiUrl,
  AuditEntity,
  BookingClosing,
  type BookingDay,
  type BookingItem,
  BookingStatus,
  bookingStatus,
  businessDateOf,
  DAY_MS,
  ErrorCode,
  type FloorPlanData,
  IDEMPOTENCY_KEY_HEADER,
  instantAt,
  keepsSeats,
  MINUTE_MS,
  minuteOfClock,
  RECORD_VERSION_HEADER,
  Role,
  type SaveBookingInput,
  type SeatRow,
} from '@cafe/shared';
import request from 'supertest';
import type { PrismaService } from '../src/core/database/prisma.service.js';
import { httpOf, loginAs } from './support/http.js';
import {
  createAccount,
  createTestApp,
  resetDatabase,
  TEST_CRON_SECRET,
  type TestClock,
} from './support/test-app.js';

const OWNER = 'owner@test.local';
const STAFF = 'staff@test.local';
/** Mỗi vòng là hai thao tác cùng lúc. Chạy dài hơn: `BOOKING_ROUNDS=5000 pnpm test:e2e test/bookings`. */
const RANDOM_ROUNDS = Number(process.env['BOOKING_ROUNDS'] ?? 150);
const ROUNDS_PER_DAY = 220;
type Method = 'get' | 'post' | 'patch';

describe('Giữ chỗ (e2e, spec 07)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let clock: TestClock;
  let cookie: string;
  let plan: FloorPlanData;
  /** Ngày mai: giờ thật của máy chạy test không ảnh hưởng đến kết quả. */
  let day: string;

  const call = (method: Method, route: ApiRoute, id = '', as = cookie) =>
    request(httpOf(app))[method](apiUrl(route, { id })).set('Cookie', as);
  const at = (time: string, date = day) => instantAt(date, minuteOfClock(time));
  /** Chuyển đồng hồ của API đến giờ này, lệch thêm vài giây. */
  const goTo = (time: string, seconds = 0) => {
    clock.reset();
    clock.advance(at(time).getTime() + seconds * 1_000 - Date.now());
  };
  const seat = (number: number): SeatRow => plan.seats.find((row) => row.number === number)!;
  const input = (numbers: number[], from = '14:00', to = '18:00', more: Partial<SaveBookingInput> = {}) => ({
    guestName: 'Minh An',
    guestCount: numbers.length,
    seatRequest: 'Ghế đôi',
    note: 'gần cửa sổ',
    startsAt: at(from).toISOString(),
    endsAt: at(to).toISOString(),
    ticketTypeId: null,
    total: 50_000,
    deposit: 0,
    seatIds: numbers.map((number) => seat(number).id),
    ...more,
  });
  const create = (body: object, as?: string) => call('post', API_ROUTES.BOOKINGS, '', as).send(body);
  const created = async (...args: Parameters<typeof input>): Promise<string> =>
    ((await create(input(...args)).expect(201)).body as { data: { id: string } }).data.id;
  const list = async (date = day): Promise<BookingDay> =>
    ((await call('get', API_ROUTES.BOOKINGS).query({ date }).expect(200)).body as { data: BookingDay }).data;
  const find = async (id: string): Promise<BookingItem> =>
    (await list()).items.find((item) => item.id === id)!;
  const statusOf = async (id: string): Promise<BookingStatus> => {
    const { serverTime, items } = await list();
    return bookingStatus(
      items.find((item) => item.id === id)!,
      Date.parse(serverTime),
    );
  };
  const errorOf = (res: { body: unknown }) => (res.body as ApiError).error;
  /** Hai lượt còn giữ của cùng một chỗ chồng giờ nhau, hỏi thẳng database. */
  const overlapCount = async (): Promise<number> => {
    const [row] = await prisma.$queryRaw<{ count: number }[]>`
      SELECT count(*)::int AS count FROM booking_seats a JOIN booking_seats b
          ON a.seat_id = b.seat_id AND a.booking_id < b.booking_id AND a.holding AND b.holding
         AND a.starts_at < b.ends_at AND b.starts_at < a.ends_at`;
    return row!.count;
  };

  beforeAll(async () => {
    ({ app, prisma, clock } = await createTestApp());
  });
  beforeEach(async () => {
    clock.reset();
    day = addDays(businessDateOf(Date.now()), 1);
    await resetDatabase(prisma);
    await createAccount(prisma, { email: OWNER, role: Role.OWNER });
    await createAccount(prisma, { email: STAFF, role: Role.STAFF });
    cookie = await loginAs(app, OWNER);
    await call('post', API_ROUTES.FLOOR_PLAN_SAMPLE).expect(204);
    plan = ((await call('get', API_ROUTES.FLOOR_PLAN).expect(200)).body as { data: FloorPlanData }).data;
  });
  afterAll(() => app.close());

  it('nhân viên ghi nhận được, danh sách trong ngày xếp theo giờ và có đủ nội dung', async () => {
    const staff = await loginAs(app, STAFF);
    await create(
      input([12, 13], '18:00', '22:00', { guestName: '  Gia   Hân ', deposit: 20_000 }),
      staff,
    ).expect(201);
    await create(input([10, 11]), staff).expect(201);
    const { items } = await list();
    expect(items.map(({ guestName }) => guestName)).toEqual(['Minh An', 'Gia Hân']);
    expect(items[0]).toMatchObject({
      guestCount: 2,
      seatRequest: 'Ghế đôi',
      note: 'gần cửa sổ',
      startsAt: at('14:00').toISOString(),
      endsAt: at('18:00').toISOString(),
      total: 50_000,
      deposit: 0,
      closing: null,
      seats: [
        { id: seat(10).id, number: 10 },
        { id: seat(11).id, number: 11 },
      ],
    });
    expect((await list(addDays(day, 1))).items).toEqual([]);
  });

  it('spec 10 BR-8: số lượt và số khách theo ngày, đủ mọi ngày được hỏi, không tính lượt đã hủy', async () => {
    const totals = (query: object, as?: string) =>
      call('get', API_ROUTES.BOOKING_DAILY_TOTALS, '', as).query(query);
    await created([10, 11], '07:30', '11:30');
    await created([10], '20:00', '24:00');
    const cancelled = await created([20, 21, 22]);
    await call('post', API_ROUTES.BOOKING_CANCEL, cancelled).send({ reason: '' }).expect(204);
    const later = addDays(day, 2);
    const period = { startsAt: at('08:00', later), endsAt: at('12:00', later) };
    await create({ ...input([10]), ...period }).expect(201);

    const { body } = await totals({ from: day, days: 3 }, await loginAs(app, STAFF)).expect(200);
    expect(body).toEqual({
      data: [
        { date: day, bookings: 2, guests: 3 },
        { date: addDays(day, 1), bookings: 0, guests: 0 },
        { date: later, bookings: 1, guests: 1 },
      ],
    });
    await totals({ from: day, days: 32 }).expect(400);
    await totals({ from: day, days: 0 }).expect(400);
    await totals({ from: day, days: 3 }, '').expect(401);
  });

  it('chưa đăng nhập thì không xem được', async () => {
    await request(httpOf(app)).get(apiUrl(API_ROUTES.BOOKINGS)).query({ date: day }).expect(401);
  });

  describe('BR-1, BR-10, BR-11 kiểm lại toàn bộ dữ liệu gửi lên', () => {
    it.each<[string, () => object, string, string]>([
      [
        'kết thúc trước bắt đầu',
        () => input([10], '18:00', '14:00'),
        ErrorCode.BOOKING_PERIOD_INVALID,
        'endsAt',
      ],
      ['trước giờ mở cửa', () => input([10], '07:29', '10:00'), ErrorCode.BOOKING_PERIOD_INVALID, 'startsAt'],
      ['sau giờ đóng cửa', () => input([10], '20:00', '24:01'), ErrorCode.BOOKING_PERIOD_INVALID, 'endsAt'],
      [
        'quá 60 ngày',
        () => {
          const date = addDays(day, 60);
          const [startsAt, endsAt] = [at('14:00', date).toISOString(), at('18:00', date).toISOString()];
          return input([10], '14:00', '18:00', { startsAt, endsAt });
        },
        ErrorCode.BOOKING_PERIOD_INVALID,
        'startsAt',
      ],
      [
        'không đủ sức chứa',
        () => input([10], '14:00', '18:00', { guestCount: 2 }),
        ErrorCode.BOOKING_CAPACITY,
        'seatIds',
      ],
      [
        'cọc lớn hơn tổng',
        () => input([10], '14:00', '18:00', { deposit: 60_000 }),
        ErrorCode.VALIDATION_FAILED,
        'deposit',
      ],
      [
        'tiền 50 đồng',
        () => input([10], '14:00', '18:00', { total: 50 }),
        ErrorCode.VALIDATION_FAILED,
        'total',
      ],
      [
        'không có chỗ',
        () => input([], '14:00', '18:00', { guestCount: 1 }),
        ErrorCode.VALIDATION_FAILED,
        'seatIds',
      ],
      [
        'không có tên',
        () => input([10], '14:00', '18:00', { guestName: '  ' }),
        ErrorCode.VALIDATION_FAILED,
        'guestName',
      ],
    ])('%s', async (_, body, code, field) => {
      const error = errorOf(await create(body()).expect(400));
      expect(error).toMatchObject({ code, details: [{ field }] });
      expect(await prisma.booking.count()).toBe(0);
    });

    it('đúng giờ mở cửa đến đúng giờ đóng cửa, trước đúng 60 ngày thì được', async () => {
      await create(input([10], '07:30', '24:00')).expect(201);
      const last = addDays(day, 59);
      const [startsAt, endsAt] = [at('14:00', last).toISOString(), at('18:00', last).toISOString()];
      await create(input([10], '14:00', '18:00', { startsAt, endsAt })).expect(201);
    });

    it('giờ hẹn đã qua: không lưu lượt vừa tạo đã thành vắng mặt', async () => {
      goTo('14:14', 50);
      await create(input([10])).expect(201);
      goTo('14:15', 1);
      expect(errorOf(await create(input([11])).expect(400)).code).toBe(ErrorCode.BOOKING_PERIOD_INVALID);
      // Đã cọc thì giữ đến hết giờ.
      await create(input([11], '14:00', '18:00', { deposit: 20_000 })).expect(201);
    });

    it('tên combo chép lúc lưu, combo ngừng bán thì không chọn được nữa', async () => {
      const { id: ticketTypeId } = await prisma.ticketType.create({
        data: { name: 'Combo 1', price: 25_000, durationMinutes: 240, drinkCount: 1 },
      });
      const id = await created([10], '14:00', '18:00', { ticketTypeId });
      await prisma.ticketType.update({
        where: { id: ticketTypeId },
        data: { name: 'Combo sáng', stoppedAt: new Date() },
      });
      await create(input([11], '14:00', '18:00', { ticketTypeId })).expect(409);
      // Sửa ghi chú của lượt cũ: tên combo giữ nguyên.
      await call('patch', API_ROUTES.BOOKING, id)
        .send(input([10], '14:00', '18:00', { ticketTypeId, note: 'gần ổ cắm' }))
        .expect(204);
      expect(await find(id)).toMatchObject({ ticketName: 'Combo 1', note: 'gần ổ cắm' });
    });
  });

  describe('BR-5, BR-6 một chỗ không có hai lượt chồng giờ', () => {
    it('chồng một phút thì báo số chỗ và khung giờ, sát nhau thì được', async () => {
      await created([10, 11]);
      const error = errorOf(await create(input([11, 12], '17:59', '20:00')).expect(409));
      expect(error.code).toBe(ErrorCode.BOOKING_SEAT_TAKEN);
      expect(error.message).toBe(
        'Chỗ 11 đã có lượt giữ từ 14:00 đến 18:00. Vui lòng chọn chỗ khác hoặc đổi giờ.',
      );
      // Chỗ 12 còn giữ được: lượt trên không giữ lại một nửa.
      await create(input([11, 12], '18:00', '20:00')).expect(201);
      await create(input([12], '14:00', '18:00')).expect(201);
      expect(await overlapCount()).toBe(0);
    });

    it('20 yêu cầu cùng lúc cho một chỗ: đúng một thành công', async () => {
      const results = await Promise.all(
        Array.from({ length: 20 }, (_, i) =>
          create(input([10], '14:00', '18:00', { guestName: `Khách ${i}` })),
        ),
      );
      const statuses = results.map(({ status }) => status);
      expect(statuses.filter((status) => status === 201)).toHaveLength(1);
      expect(statuses.filter((status) => status === 409)).toHaveLength(19);
      expect(await prisma.booking.count()).toBe(1);
    });

    it('các nhóm tranh nhau chỗ đan xen: không nhóm nào giữ được một nửa', async () => {
      const groups = [
        [1, 2, 3],
        [3, 4, 5],
        [5, 6, 1],
        [2, 4, 6],
        [6, 5, 4],
        [3, 2, 1],
      ];
      const results = await Promise.all(groups.map((numbers) => create(input(numbers))));
      expect(results.every(({ status }) => status === 201 || status === 409)).toBe(true);
      const rows = await prisma.booking.findMany({ include: { seats: true } });
      expect(rows).toHaveLength(results.filter(({ status }) => status === 201).length);
      expect(rows.every(({ seats }) => seats.length === 3)).toBe(true);
      expect(await overlapCount()).toBe(0);
    });

    it('database tự từ chối, kể cả khi ghi thẳng không qua API', async () => {
      await created([10]);
      const { id: bookingId } = await prisma.booking.create({
        data: { guestCount: 1, startsAt: at('15:00'), endsAt: at('16:00'), total: 0, deposit: 0 },
      });
      const row = { bookingId, seatId: seat(10).id, startsAt: at('15:00'), endsAt: at('16:00') };
      await expect(prisma.bookingSeat.create({ data: row })).rejects.toThrow(/booking_seats_no_overlap/);
      // Giờ của chỗ phải đúng bằng giờ của lượt.
      await expect(
        prisma.bookingSeat.create({ data: { ...row, startsAt: at('18:00'), endsAt: at('19:00') } }),
      ).rejects.toThrow();
    });

    it('BR-7 gửi lại cùng một yêu cầu chỉ tạo một lượt', async () => {
      const key = randomUUID();
      const send = () => create(input([10])).set(IDEMPOTENCY_KEY_HEADER, key);
      const results = await Promise.all([send(), send(), send()]);
      expect(results.map(({ status }) => status)).toEqual([201, 201, 201]);
      expect(new Set(results.map(({ body }) => (body as { data: { id: string } }).data.id)).size).toBe(1);
      expect(await prisma.booking.count()).toBe(1);
    });
  });

  describe('BR-2, BR-3 không ai nhấn gì', () => {
    it('chưa cọc: sau 15 phút thành vắng mặt, chỗ giữ được cho khách khác', async () => {
      const id = await created([10, 11]);
      goTo('14:14', 50);
      expect(await statusOf(id)).toBe(BookingStatus.LATE);
      await create(input([11], '14:30', '16:00')).expect(409);
      goTo('14:15', 1);
      expect(await statusOf(id)).toBe(BookingStatus.NO_SHOW);
      await create(input([11], '14:30', '16:00')).expect(201);
      expect(await find(id)).toMatchObject({ closing: BookingClosing.NO_SHOW });
      expect(await overlapCount()).toBe(0);
    });

    it('đã cọc: giữ đến hết giờ', async () => {
      const id = await created([10], '14:00', '18:00', { deposit: 50_000 });
      goTo('17:50');
      expect(await statusOf(id)).toBe(BookingStatus.LATE);
      await create(input([10], '17:55', '20:00')).expect(409);
      await create(input([10], '18:00', '20:00')).expect(201);
    });

    it('lượt vắng mặt không chặn việc tạm ngưng chỗ, lượt còn giữ thì có (spec 06 BR-6)', async () => {
      await created([10]);
      await created([10], '18:00', '20:00');
      const pause = () => call('post', API_ROUTES.SEAT_PAUSE, seat(10).id).send({ reason: 'Hỏng đèn' });
      const error = errorOf(await pause().expect(409));
      expect(error.code).toBe(ErrorCode.SEAT_HAS_BOOKINGS);
      expect(error.message).toContain('Chỗ 10 còn 2 lượt giữ chỗ');
      goTo('18:15', 1);
      await pause().expect(204);
      expect(errorOf(await create(input([10], '19:00', '20:00')).expect(409)).code).toBe(
        ErrorCode.BOOKING_SEAT_UNAVAILABLE,
      );
    });

    it('tạm ngưng và giữ chỗ cùng lúc: không bao giờ được cả hai', async () => {
      for (let round = 1; round <= 6; round++) {
        const [pause, booking] = await Promise.all([
          call('post', API_ROUTES.SEAT_PAUSE, seat(round).id).send({ reason: 'Hỏng đèn' }),
          create(input([round])),
        ]);
        expect([pause.status, booking.status].sort((a, b) => a - b)).toEqual(
          pause.status === 204 ? [204, 409] : [201, 409],
        );
      }
    });
  });

  describe('Thao tác với một lượt', () => {
    it('đã đến, hoàn tác, vắng mặt, hoàn tác', async () => {
      const id = await created([10]);
      goTo('14:05');
      await call('post', API_ROUTES.BOOKING_ARRIVE, id).expect(204);
      expect(await statusOf(id)).toBe(BookingStatus.ARRIVED);
      // Đã đến rồi thì không đánh dấu vắng mặt hay hủy được.
      await call('post', API_ROUTES.BOOKING_NO_SHOW, id).expect(409);
      await call('post', API_ROUTES.BOOKING_CANCEL, id).send({ reason: null }).expect(409);
      await call('post', API_ROUTES.BOOKING_REOPEN, id).expect(204);
      expect(await statusOf(id)).toBe(BookingStatus.LATE);
      await call('post', API_ROUTES.BOOKING_NO_SHOW, id).expect(204);
      expect(await statusOf(id)).toBe(BookingStatus.NO_SHOW);
      await call('post', API_ROUTES.BOOKING_REOPEN, id).expect(204);
      expect(await statusOf(id)).toBe(BookingStatus.LATE);
    });

    it('khách đến sau hạn chờ: nhận được nếu chỗ chưa giữ cho người khác', async () => {
      const [late, other] = [await created([10]), await created([11])];
      goTo('14:20');
      await call('post', API_ROUTES.BOOKING_ARRIVE, late).expect(204);
      expect(await statusOf(late)).toBe(BookingStatus.ARRIVED);
      await created([11], '14:30', '16:00');
      const error = errorOf(await call('post', API_ROUTES.BOOKING_ARRIVE, other).expect(409));
      expect(error.message).toContain('Chỗ 11 đã có lượt giữ từ 14:30 đến 16:00');
    });

    it('BR-13 hủy rồi hoàn tác: được khi chỗ chưa giữ cho người khác và chưa hết giờ', async () => {
      const id = await created([10]);
      await call('post', API_ROUTES.BOOKING_CANCEL, id).send({ reason: 'Khách bận' }).expect(204);
      expect(await find(id)).toMatchObject({
        closing: BookingClosing.CANCELLED,
        cancelReason: 'Khách bận',
        closedAt: expect.any(String),
        createdAt: expect.any(String),
      });
      await call('post', API_ROUTES.BOOKING_REOPEN, id).expect(204);
      expect(await find(id)).toMatchObject({ closing: null, cancelReason: null, closedAt: null });
      await call('post', API_ROUTES.BOOKING_CANCEL, id).send({ reason: null }).expect(204);
      const taker = await created([10], '15:00', '16:00');
      expect(errorOf(await call('post', API_ROUTES.BOOKING_REOPEN, id).expect(409)).code).toBe(
        ErrorCode.BOOKING_SEAT_TAKEN,
      );
      await call('post', API_ROUTES.BOOKING_CANCEL, taker).send({ reason: null }).expect(204);
      goTo('18:00', 1);
      expect(errorOf(await call('post', API_ROUTES.BOOKING_REOPEN, id).expect(409)).code).toBe(
        ErrorCode.BOOKING_STATUS_CONFLICT,
      );
    });

    it('BR-12 khách đã đến đổi sang chỗ khác: giờ giữ nguyên, chỗ cũ giữ được cho người khác', async () => {
      const id = await created([10]);
      goTo('14:05');
      await call('post', API_ROUTES.BOOKING_ARRIVE, id).expect(204);
      goTo('15:00');
      await call('patch', API_ROUTES.BOOKING, id)
        .send(input([12]))
        .expect(204);
      const booking = await find(id);
      expect(booking.seats.map(({ number }) => number)).toEqual([12]);
      expect(booking.arrivedAt).not.toBeNull();
      await create(input([10], '15:00', '18:00')).expect(201);
    });

    it('đổi giờ sang khung chồng lên chính lượt đó, và sang chỗ vừa trống giờ', async () => {
      const id = await created([10]);
      await created([11], '18:00', '20:00');
      await call('patch', API_ROUTES.BOOKING, id)
        .send(input([10], '15:00', '19:00'))
        .expect(204);
      // Chỗ 11 vướng ở giờ mới, chỗ 10 thì không.
      await call('patch', API_ROUTES.BOOKING, id)
        .send(input([11], '15:00', '19:00'))
        .expect(409);
      expect((await find(id)).seats.map(({ number }) => number)).toEqual([10]);
    });

    it('khách vắng mặt xin đến muộn hơn: sửa giờ là lượt được giữ lại', async () => {
      const id = await created([10]);
      goTo('14:05');
      await call('post', API_ROUTES.BOOKING_NO_SHOW, id).expect(204);
      await call('patch', API_ROUTES.BOOKING, id)
        .send(input([10], '15:00', '18:00'))
        .expect(204);
      expect(await statusOf(id)).toBe(BookingStatus.BOOKED);
      await create(input([10], '16:00', '17:00')).expect(409);
    });

    it('BR-9 hai người cùng sửa: người lưu sau phải tải lại', async () => {
      const id = await created([10]);
      const { version } = await find(id);
      const edit = (note: string) =>
        call('patch', API_ROUTES.BOOKING, id)
          .set(RECORD_VERSION_HEADER, version)
          .send(input([10], '14:00', '18:00', { note }));
      const results = await Promise.all([edit('một'), edit('hai')]);
      expect(results.map(({ status }) => status).sort((a, b) => a - b)).toEqual([204, 409]);
      const stale = results.find(({ status }) => status === 409)!;
      expect(errorOf(stale).code).toBe(ErrorCode.STALE_VERSION);
    });

    it('lượt không có thật thì 404', async () => {
      await call('post', API_ROUTES.BOOKING_ARRIVE, randomUUID()).expect(404);
    });
  });

  it('bỏ mặc mọi lượt: hết ngày không chỗ nào còn bị giữ', async () => {
    await created([10, 11]);
    await created([12], '14:00', '24:00', { deposit: 50_000 });
    goTo('24:00');
    const { serverTime, items } = await list();
    expect(items.filter((item) => keepsSeats(item, Date.parse(serverTime)))).toEqual([]);
    const pause = (number: number) =>
      call('post', API_ROUTES.SEAT_PAUSE, seat(number).id).send({ reason: 'Hỏng đèn' });
    for (const number of [10, 11, 12]) await pause(number).expect(204);
  });

  it(
    'thao tác ngẫu nhiên từ hai máy: sau mỗi lượt không chỗ nào chồng giờ',
    { timeout: 300_000 },
    async () => {
      let seed = 11;
      const random = (max: number) => {
        seed = (seed * 48_271) % 2_147_483_647;
        return seed % max;
      };
      const clockText = (minute: number) =>
        `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`;
      const ids: string[] = [];
      const step = async () => {
        const from = 480 + random(80) * 10;
        const body = input(
          [1 + random(6), 7 + random(3)],
          clockText(from),
          clockText(from + 30 + random(12) * 10),
          {
            deposit: random(2) * 50_000,
          },
        );
        const id = ids[random(Math.max(ids.length, 1))];
        const action = random(7);
        if (!id || action < 2) {
          const res = await create(body);
          if (res.status === 201) ids.push((res.body as { data: { id: string } }).data.id);
          return res.status;
        }
        if (action < 4) return (await call('patch', API_ROUTES.BOOKING, id).send(body)).status;
        if (action === 4) return (await call('post', API_ROUTES.BOOKING_ARRIVE, id)).status;
        if (action === 5)
          return (await call('post', API_ROUTES.BOOKING_CANCEL, id).send({ reason: null })).status;
        return (await call('post', API_ROUTES.BOOKING_REOPEN, id)).status;
      };
      for (let round = 0; round < RANDOM_ROUNDS; round++) {
        if (round % ROUNDS_PER_DAY === 0) {
          day = addDays(day, 1);
          goTo('08:00');
          cookie = await loginAs(app, OWNER);
        }
        const statuses = await Promise.all([step(), step()]);
        expect(statuses.filter((status) => status >= 500)).toEqual([]);
        expect(await overlapCount()).toBe(0);
        clock.advance(4 * MINUTE_MS);
      }
      expect(ids.length).toBeGreaterThan(20);
    },
  );

  it('nhật ký thay đổi không có tên khách, loại bàn, ghi chú, lý do', async () => {
    const id = await created([10], '14:00', '18:00', { guestName: 'Khách Bí Mật' });
    await call('post', API_ROUTES.BOOKING_CANCEL, id).send({ reason: 'Lý do riêng' }).expect(204);
    const logs = await prisma.auditLog.findMany({ where: { entity: AuditEntity.BOOKING } });
    expect(logs).toHaveLength(2);
    const text = JSON.stringify(logs);
    for (const secret of ['Bí Mật', 'Ghế đôi', 'cửa sổ', 'Lý do riêng']) expect(text).not.toContain(secret);
    expect(logs[0]!.label).toBe(`14:00 ${day.split('-').reverse().join('/')}`);
  });

  it('tên khách, ghi chú, lý do hủy xóa trắng sau 90 ngày, lượt vẫn còn', async () => {
    const id = await created([10]);
    await call('post', API_ROUTES.BOOKING_CANCEL, id).send({ reason: 'Khách bận' }).expect(204);
    const clean = () =>
      request(httpOf(app))
        .get(apiUrl(API_ROUTES.JOB_RETENTION))
        .set('Authorization', `Bearer ${TEST_CRON_SECRET}`)
        .expect(200);
    goTo('13:00');
    clock.advance(90 * DAY_MS);
    await clean();
    expect((await prisma.booking.findUniqueOrThrow({ where: { id } })).guestName).toBe('Minh An');
    clock.advance(120 * MINUTE_MS);
    await clean();
    expect(await prisma.booking.findUniqueOrThrow({ where: { id } })).toMatchObject({
      guestName: null,
      note: null,
      cancelReason: null,
      guestCount: 1,
      total: 50_000,
    });
  });
});

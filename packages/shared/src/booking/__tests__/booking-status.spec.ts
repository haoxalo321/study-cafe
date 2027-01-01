import { describe, expect, it } from 'vitest';
import { BookingClosing, BookingStatus } from '../../enums/booking.enum.js';
import { instantAt, MINUTE_MS, minuteOfClock } from '../../constants/time.js';
import {
  BookingAction,
  type BookingMilestones,
  bookingStatus,
  canDo,
  heldUntil,
  keepsSeats,
  overlaps,
} from '../booking-status.js';

const DAY = '2026-12-18';
const at = (clock: string, seconds = 0) => instantAt(DAY, minuteOfClock(clock)).getTime() + seconds * 1_000;
const booking = (changes: Partial<BookingMilestones> = {}): BookingMilestones => ({
  startsAt: new Date(at('14:00')),
  endsAt: new Date(at('18:00')),
  deposit: 0,
  arrivedAt: null,
  closing: null,
  ...changes,
});
const DEPOSIT = { deposit: 50_000 };
const ARRIVED = { arrivedAt: new Date(at('14:05')) };

describe('Trạng thái lượt giữ chỗ (spec 07 §3)', () => {
  // Từng mốc kiểm trước 1 giây, đúng lúc, sau 1 giây.
  it.each<[string, Partial<BookingMilestones>, string, [BookingStatus, BookingStatus, BookingStatus]]>([
    ['còn 30 phút', {}, '13:30', [BookingStatus.BOOKED, BookingStatus.SOON, BookingStatus.SOON]],
    ['đến giờ hẹn', {}, '14:00', [BookingStatus.SOON, BookingStatus.SOON, BookingStatus.LATE]],
    [
      'chưa cọc, sau 15 phút',
      {},
      '14:15',
      [BookingStatus.LATE, BookingStatus.NO_SHOW, BookingStatus.NO_SHOW],
    ],
    ['đã cọc, sau 15 phút', DEPOSIT, '14:15', [BookingStatus.LATE, BookingStatus.LATE, BookingStatus.LATE]],
    ['đã cọc, hết giờ', DEPOSIT, '18:00', [BookingStatus.LATE, BookingStatus.NO_SHOW, BookingStatus.NO_SHOW]],
    [
      'đã đến, hết giờ',
      ARRIVED,
      '18:00',
      [BookingStatus.ARRIVED, BookingStatus.ARRIVED, BookingStatus.ARRIVED],
    ],
  ])('%s', (_, changes, clock, [before, exactly, after]) => {
    const row = booking(changes);
    expect([-1, 0, 1].map((seconds) => bookingStatus(row, at(clock, seconds)))).toEqual([
      before,
      exactly,
      after,
    ]);
  });

  it('cách đóng đã lưu luôn được dùng', () => {
    for (const closing of Object.values(BookingClosing))
      expect(bookingStatus(booking({ closing, ...DEPOSIT }), at('10:00'))).toBe(closing);
  });

  it('BR-2 lượt ngắn hơn hạn chờ thì hết giờ đã giữ là hết hạn', () => {
    const short = booking({ endsAt: new Date(at('14:10')) });
    expect(heldUntil(short)).toBe(at('14:10'));
  });

  it('không lượt nào giữ chỗ quá giờ kết thúc mà chưa ai đến', () => {
    for (const changes of [{}, DEPOSIT]) expect(keepsSeats(booking(changes), at('18:00'))).toBe(false);
  });

  it('nhận giờ dạng chuỗi ISO từ API', () => {
    const row = booking({ startsAt: '2026-12-18T07:00:00.000Z', endsAt: '2026-12-18T11:00:00.000Z' });
    expect(bookingStatus(row, at('13:45'))).toBe(BookingStatus.SOON);
  });

  it('BR-5 hai lượt sát nhau không chồng giờ, chồng một phút thì có', () => {
    const next = (clock: string) => booking({ startsAt: new Date(at(clock)), endsAt: new Date(at('22:00')) });
    expect(overlaps(booking(), next('18:00'))).toBe(false);
    expect(overlaps(next('18:00'), booking())).toBe(false);
    expect(overlaps(booking(), next('17:59'))).toBe(true);
  });
});

describe('Việc làm được với một lượt', () => {
  const allowed = (changes: Partial<BookingMilestones>, now: number) =>
    Object.values(BookingAction).filter((action) => canDo(action, booking(changes), now));
  const { ARRIVE, EDIT, NO_SHOW, CANCEL, REOPEN } = BookingAction;
  const NO_SHOW_MARKED = { closing: BookingClosing.NO_SHOW };
  const CANCELLED = { closing: BookingClosing.CANCELLED };

  it.each<[string, Partial<BookingMilestones>, number, BookingAction[]]>([
    ['hôm trước', {}, at('14:00') - 24 * 60 * MINUTE_MS, [EDIT, CANCEL]],
    ['trong ngày, chưa đến giờ', {}, at('10:00'), [ARRIVE, EDIT, CANCEL]],
    ['trễ hẹn', {}, at('14:05'), [ARRIVE, EDIT, NO_SHOW, CANCEL]],
    ['hết hạn chờ: khách đến muộn vẫn nhận được', {}, at('14:20'), [ARRIVE, EDIT]],
    ['đã đến', ARRIVED, at('15:00'), [EDIT, REOPEN]],
    ['đánh dấu vắng mặt nhầm, còn hạn chờ', NO_SHOW_MARKED, at('14:10'), [ARRIVE, EDIT, REOPEN]],
    ['vắng mặt, hết hạn chờ', NO_SHOW_MARKED, at('14:20'), [ARRIVE, EDIT]],
    ['đã hủy', CANCELLED, at('10:00'), [REOPEN]],
  ])('%s', (_, changes, now, actions) => {
    expect(allowed(changes, now)).toEqual(actions);
  });

  it('hết giờ đã giữ thì không làm được gì nữa', () => {
    for (const changes of [{}, DEPOSIT, ARRIVED, NO_SHOW_MARKED, CANCELLED])
      expect(allowed(changes, at('18:00'))).toEqual([]);
  });
});

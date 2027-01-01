import { describe, expect, it } from 'vitest';
import { instantAt, minuteOfClock } from '../../constants/time.js';
import { BookingClosing } from '../../enums/booking.enum.js';
import { dayCounts, seatsByHour } from '../day-summary.js';

const DATE = '2027-01-15';
const at = (clock: string) => instantAt(DATE, minuteOfClock(clock));
const NOW = at('15:00').getTime();

const booking = (
  from: string,
  to: string,
  seatIds: string[],
  more: { arrivedAt?: Date; closing?: BookingClosing; deposit?: number } = {},
) => ({
  startsAt: at(from),
  endsAt: at(to),
  deposit: 0,
  arrivedAt: null,
  closing: null,
  guestCount: seatIds.length,
  seats: seatIds.map((id) => ({ id })),
  ...more,
});
const seatsAt = (items: Parameters<typeof seatsByHour>[0], clock: string) =>
  seatsByHour(items, DATE, NOW).find(({ from }) => from === minuteOfClock(clock))?.seats;

describe('dayCounts (spec 10 BR-6)', () => {
  it('ba nhóm đầu cộng lại bằng tất cả, lượt hết hạn chờ nằm trong nhóm vắng mặt', () => {
    const counts = dayCounts(
      [
        booking('18:00', '22:00', ['a', 'b']),
        booking('14:55', '18:00', ['c']),
        booking('14:00', '18:00', ['d', 'e', 'f'], { arrivedAt: at('14:02') }),
        booking('14:30', '18:00', ['g']),
        booking('20:00', '22:00', ['h', 'i'], { closing: BookingClosing.CANCELLED }),
      ],
      NOW,
    );
    expect(counts).toEqual({
      waiting: { bookings: 2, guests: 3 },
      arrived: { bookings: 1, guests: 3 },
      ended: { bookings: 2, guests: 3 },
      all: { bookings: 5, guests: 9 },
    });
  });

  it('ngày trống', () => {
    expect(dayCounts([], NOW).all).toEqual({ bookings: 0, guests: 0 });
  });
});

describe('seatsByHour (spec 10 BR-7)', () => {
  it('đủ các giờ từ 7:30 đến 24:00', () => {
    const hours = seatsByHour([], DATE, NOW);
    expect(hours).toHaveLength(17);
    expect(hours[0]).toEqual({ from: minuteOfClock('07:30'), to: minuteOfClock('08:00'), seats: 0 });
    expect(hours.at(-1)).toMatchObject({ from: minuteOfClock('23:00'), to: minuteOfClock('24:00') });
  });

  it('hai lượt sát nhau trên một chỗ không bị đếm hai lần', () => {
    const items = [booking('16:00', '18:00', ['a', 'b']), booking('18:00', '22:00', ['a'])];
    expect(seatsAt(items, '17:00')).toBe(2);
    expect(seatsAt(items, '18:00')).toBe(1);
    expect(seatsAt(items, '22:00')).toBe(0);
    const inOneHour = [booking('16:00', '18:30', ['a']), booking('18:30', '22:00', ['a'])];
    expect(seatsAt(inOneHour, '18:00')).toBe(1);
  });

  it('không tính lượt vắng mặt và đã hủy, vẫn tính khách đã đến', () => {
    const items = [
      booking('14:00', '18:00', ['a']),
      booking('16:00', '18:00', ['b'], { closing: BookingClosing.CANCELLED }),
      booking('14:00', '18:00', ['c'], { arrivedAt: at('14:00') }),
      booking('14:00', '18:00', ['d'], { deposit: 20_000 }),
    ];
    expect(seatsAt(items, '16:00')).toBe(2);
  });
});

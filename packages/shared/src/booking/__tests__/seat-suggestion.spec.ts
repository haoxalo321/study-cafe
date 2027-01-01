import { describe, expect, it } from 'vitest';
import type { SeatRow } from '../../schemas/floor-plan/floor-plan.schema.js';
import { suggestSeats } from '../seat-suggestion.js';

const version = '';
const zone = (name: string) => ({ id: name, name, labelX: 0, labelY: 0, version });
const zones = ['Bàn dài', 'Cửa sổ bàn dài', 'Mặt tiền', 'Bục gỗ'].map(zone);
const seatTypes = [
  { id: 'chair', name: 'Ghế', capacity: 1, shape: 'CHAIR' as const, version },
  { id: 'stool', name: 'Ghế quầy', capacity: 1, shape: 'STOOL' as const, version },
  { id: 'floor', name: 'Bàn bệt', capacity: 4, shape: 'FLOOR_TABLE' as const, version },
];
const seat = (number: number, zoneId: string, seatTypeId: string, right: number | null): SeatRow => ({
  id: String(number),
  number,
  zoneId,
  seatTypeId,
  rightSeatId: right === null ? null : String(right),
  x: 0,
  y: 0,
  rotation: 0,
  pauseReason: null,
  version,
});
// Bàn dài 1-2-3-4, cửa sổ 5-6, mặt tiền 7-8 và 9 đứng riêng, bục gỗ hai bàn bệt 10, 11.
const seats = [
  seat(1, 'Bàn dài', 'chair', 2),
  seat(2, 'Bàn dài', 'chair', 3),
  seat(3, 'Bàn dài', 'chair', 4),
  seat(4, 'Bàn dài', 'chair', null),
  seat(5, 'Cửa sổ bàn dài', 'stool', 6),
  seat(6, 'Cửa sổ bàn dài', 'stool', null),
  seat(7, 'Mặt tiền', 'stool', 8),
  seat(8, 'Mặt tiền', 'stool', null),
  seat(9, 'Mặt tiền', 'stool', null),
  seat(10, 'Bục gỗ', 'floor', null),
  seat(11, 'Bục gỗ', 'floor', null),
];
const suggest = (
  guestCount: number,
  seatRequest = '',
  note = '',
  { taken = [] as number[], rows = seats } = {},
) => {
  const result = suggestSeats({ zones, seatTypes, seats: rows }, new Set(taken.map(String)), {
    guestCount,
    seatRequest,
    note,
  });
  return result && { seats: result.seatIds.map(Number), missedZone: result.missedZone };
};

describe('Gợi ý chỗ (spec 07 §5)', () => {
  it('tin mẫu: ghế đôi, mặt tiền → hai chỗ liền kề ở mặt tiền', () => {
    expect(suggest(2, 'Ghế đôi', 'ghế đôi hướng ra mặt tiền')).toEqual({ seats: [7, 8], missedZone: null });
  });
  it('ghế đơn một khách', () => expect(suggest(1, 'Ghế đơn')).toEqual({ seats: [1], missedZone: null }));
  it('ghế đôi cho một khách vẫn là hai chỗ', () => expect(suggest(1, 'ghe doi')?.seats).toEqual([1, 2]));
  it('ghế đôi cho bốn khách là bốn chỗ liền nhau', () =>
    expect(suggest(4, 'Ghế đôi')?.seats).toEqual([1, 2, 3, 4]));
  it('theo tên loại chỗ', () => {
    expect(suggest(3, 'bàn bệt')?.seats).toEqual([10]);
    expect(suggest(1, 'Ghế quầy')?.seats).toEqual([5]);
  });
  it('tên khu dài khớp trước', () => expect(suggest(1, '', 'ngồi cửa sổ bàn dài')?.seats).toEqual([5]));
  it('khu khách muốn đã hết: gợi ý khu khác và nói rõ', () => {
    expect(suggest(2, 'Ghế đôi', 'mặt tiền', { taken: [7] })).toEqual({
      seats: [1, 2],
      missedZone: 'Mặt tiền',
    });
  });
  it('một khách không chiếm bàn bốn người khi còn chỗ đơn', () => {
    expect(suggest(1)?.seats).toEqual([1]);
    expect(suggest(4)?.seats).toEqual([1, 2, 3, 4]);
  });
  it('không gợi ý chỗ đã giữ hoặc đang tạm ngưng', () => {
    const rows = seats.map((row) => (row.number === 2 ? { ...row, pauseReason: 'Hỏng đèn' } : row));
    expect(suggest(2, 'Ghế đôi', '', { rows, taken: [5] })?.seats).toEqual([3, 4]);
  });
  it('không đủ chỗ liền nhau: lấy trong cùng một khu', () => {
    expect(suggest(2, '', 'bàn dài', { taken: [2, 4] })?.seats).toEqual([1, 3]);
  });
  it('ghế đôi mà không còn hai chỗ liền nhau: báo hết', () => {
    expect(suggest(2, 'Ghế đôi', '', { taken: [1, 3, 5, 7] })).toBeNull();
  });
  it('đông hơn mọi khu thì không gợi ý', () => expect(suggest(20)).toBeNull());
  it('các chỗ quanh bàn nối thành vòng: không lặp vô hạn', () => {
    const round = [1, 2, 3].map((n) => seat(n, 'Bàn dài', 'chair', (n % 3) + 1));
    expect(suggest(3, '', '', { rows: round })?.seats).toEqual([1, 2, 3]);
    expect(suggest(4, '', '', { rows: round })).toBeNull();
  });
});

import { FLOOR_HEIGHT, FLOOR_WIDTH } from '@cafe/shared';
import { SAMPLE_FLOOR_PLAN } from '../domain/sample-floor-plan.js';

describe('Sơ đồ mẫu (spec 06)', () => {
  const { seats, zones, seatTypes } = SAMPLE_FLOOR_PLAN;
  const at = (number: number) => seats[number - 1]!;

  it('60 chỗ, đánh số liền, nằm trong khung vẽ, không đè lên nhau', () => {
    expect(seats.map(({ number }) => number)).toEqual(Array.from({ length: 60 }, (_, index) => index + 1));
    for (const { x, y } of seats) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(FLOOR_WIDTH);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(FLOOR_HEIGHT);
    }
    for (const a of seats)
      for (const b of seats)
        if (a.number < b.number) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(60);
  });

  it('khu, loại chỗ nào cũng có chỗ ngồi', () => {
    expect(new Set(seats.map(({ zone }) => zone))).toEqual(new Set(zones.map(({ name }) => name)));
    expect(new Set(seats.map(({ seatType }) => seatType))).toEqual(
      new Set(seatTypes.map(({ name }) => name)),
    );
  });

  it('bên phải tính theo hướng người ngồi, cùng khu, mỗi chỗ chỉ ở bên phải một chỗ', () => {
    // Nhìn ra mặt tiền (đông): bên phải là chỗ phía dưới. Nhìn ra cửa sổ (nam): bên phải là chỗ phía tây.
    expect(at(10).right).toBe(11);
    expect(at(17).right).toBeNull();
    expect(at(37).right).toBe(36);
    const rights = seats.flatMap(({ right }) => right ?? []);
    expect(new Set(rights).size).toBe(rights.length);
    for (const { right, zone } of seats) if (right) expect(at(right).zone).toBe(zone);
  });
});

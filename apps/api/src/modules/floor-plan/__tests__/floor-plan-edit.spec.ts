import type { SaveFloorPlanInput, SeatDraft } from '@cafe/shared';
import { StaleVersionError } from '../../../common/ports/record-version.port.js';
import {
  SeatNumberTakenError,
  SeatTypeNotFoundError,
  ZoneNotFoundError,
} from '../domain/floor-plan.errors.js';
import { applyEdit, type FloorPlanState } from '../domain/floor-plan-edit.js';

type Stored = FloorPlanState['seats'][number];
const seat = (number: number, more: Partial<Stored> = {}): Stored => ({
  id: `seat-${number}`,
  version: 'v1',
  number,
  zoneId: 'hall',
  seatTypeId: 'chair',
  rightSeatId: null,
  x: number,
  y: number,
  rotation: 0,
  retired: false,
  ...more,
});
const plan = (...seats: Stored[]): FloorPlanState => ({
  zones: [
    { id: 'hall', version: 'z1' },
    { id: 'quiet', version: 'z1' },
  ],
  seatTypeIds: ['chair'],
  seats,
});
const draft = (stored: Stored, more: Partial<SeatDraft> = {}): SeatDraft => ({ ...stored, ...more });
const edit = (input: Partial<SaveFloorPlanInput>): SaveFloorPlanInput => ({
  seats: [],
  retired: [],
  labels: [],
  ...input,
});

describe('Chỉnh sơ đồ (spec 06)', () => {
  it('hai chỗ đổi số cho nhau thì được, trùng số thì không, kể cả với chỗ đã ngưng dùng', () => {
    const [one, two, old] = [seat(1), seat(2), seat(3, { retired: true })];
    const swapped = applyEdit(
      plan(one, two, old),
      edit({ seats: [draft(one, { number: 2 }), draft(two, { number: 1 })] }),
    );
    expect(swapped.seats.map(({ number }) => number)).toEqual([2, 1]);
    for (const taken of [2, 3])
      expect(() => applyEdit(plan(one, two, old), edit({ seats: [draft(one, { number: taken })] }))).toThrow(
        SeatNumberTakenError,
      );
  });

  it('chỗ, khu có người khác vừa sửa → từ chối; chỗ khác thì không ảnh hưởng', () => {
    const [one, two] = [seat(1, { version: 'v2' }), seat(2)];
    const current = plan(one, two);
    const seen = { version: 'v1' };
    for (const input of [
      edit({ seats: [draft(one, seen)] }),
      edit({ seats: [draft(one, { version: null })] }),
      edit({ seats: [draft(seat(9))] }),
      edit({ retired: [{ id: one.id, ...seen }] }),
      edit({ labels: [{ id: 'hall', version: 'cũ', labelX: 1, labelY: 1 }] }),
    ])
      expect(() => applyEdit(current, input)).toThrow(StaleVersionError);
    expect(applyEdit(current, edit({ seats: [draft(two, { x: 50 })] })).seats).toMatchObject([{ x: 50 }]);
  });

  it('khu hoặc loại chỗ không có → từ chối', () => {
    const one = seat(1);
    expect(() => applyEdit(plan(one), edit({ seats: [draft(one, { zoneId: 'x' })] }))).toThrow(
      ZoneNotFoundError,
    );
    expect(() => applyEdit(plan(one), edit({ seats: [draft(one, { seatTypeId: 'x' })] }))).toThrow(
      SeatTypeNotFoundError,
    );
  });

  it('BR-9: ngưng dùng hoặc chuyển khu thì chỗ bên trái mất liên kết, dù không nằm trong lần sửa', () => {
    const [left, right] = [seat(1, { rightSeatId: 'seat-2' }), seat(2)];
    const retired = applyEdit(plan(left, right), edit({ retired: [{ id: right.id, version: 'v1' }] }));
    const moved = applyEdit(plan(left, right), edit({ seats: [draft(right, { zoneId: 'quiet' })] }));
    for (const result of [retired, moved])
      expect(result.seats.find(({ id }) => id === left.id)).toMatchObject({ rightSeatId: null });
    expect(retired.seats.find(({ id }) => id === right.id)).toMatchObject({ retired: true });
  });

  it('BR-9: liên kết mới chọn thắng liên kết cũ đến cùng một chỗ', () => {
    const [a, b, c] = [seat(1, { rightSeatId: 'seat-3' }), seat(2), seat(3)];
    const { seats } = applyEdit(plan(a, b, c), edit({ seats: [draft(b, { rightSeatId: c.id })] }));
    expect(seats).toMatchObject([
      { id: b.id, rightSeatId: c.id },
      { id: a.id, rightSeatId: null },
    ]);
  });

  it('dùng lại chỗ đã ngưng dùng', () => {
    const old = seat(5, { retired: true });
    expect(applyEdit(plan(old), edit({ seats: [draft(old)] })).seats).toMatchObject([
      { number: 5, retired: false },
    ]);
  });
});

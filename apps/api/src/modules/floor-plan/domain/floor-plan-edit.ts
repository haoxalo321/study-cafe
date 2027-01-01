import type { SaveFloorPlanInput, SeatDraft } from '@cafe/shared';
import { StaleVersionError } from '../../../common/ports/record-version.port.js';
import { SeatNumberTakenError, SeatTypeNotFoundError, ZoneNotFoundError } from './floor-plan.errors.js';

export interface SeatState extends Omit<SeatDraft, 'version'> {
  retired: boolean;
}

/** Sơ đồ đang lưu, đọc sau khi khóa. */
export interface FloorPlanState {
  zones: { id: string; version: string }[];
  seatTypeIds: string[];
  /** Cả chỗ đã ngưng dùng. */
  seats: (SeatState & { version: string })[];
}

export interface FloorPlanEdit {
  /** Chỗ mới và chỗ có thay đổi, đủ mọi cột. */
  seats: SeatState[];
  labels: { id: string; labelX: number; labelY: number }[];
}

/** Chỉ giữ các cột được lưu. */
const toState = (seat: Omit<SeatState, 'retired'>, retired: boolean): SeatState => ({
  id: seat.id,
  number: seat.number,
  zoneId: seat.zoneId,
  seatTypeId: seat.seatTypeId,
  rightSeatId: seat.rightSeatId,
  x: seat.x,
  y: seat.y,
  rotation: seat.rotation,
  retired,
});

/**
 * Áp một lần chỉnh sơ đồ lên bản đang lưu (spec 06 §6). Chỗ nào có người khác vừa sửa thì cả lần lưu bị từ chối, chỗ khác
 * thì không ảnh hưởng nhau.
 */
export function applyEdit(current: FloorPlanState, input: SaveFloorPlanInput): FloorPlanEdit {
  const stored = new Map(current.seats.map((seat) => [seat.id, seat]));
  const zones = new Map(current.zones.map((zone) => [zone.id, zone]));
  const changed = new Map<string, SeatState>();

  for (const draft of input.seats) {
    if ((stored.get(draft.id)?.version ?? null) !== draft.version) throw new StaleVersionError();
    if (!zones.has(draft.zoneId)) throw new ZoneNotFoundError();
    if (!current.seatTypeIds.includes(draft.seatTypeId)) throw new SeatTypeNotFoundError();
    changed.set(draft.id, toState(draft, false));
  }
  for (const { id, version } of input.retired) {
    const seat = stored.get(id);
    if (seat?.version !== version) throw new StaleVersionError();
    changed.set(id, toState(seat, true));
  }
  for (const { id, version } of input.labels)
    if (zones.get(id)?.version !== version) throw new StaleVersionError();

  const untouched = current.seats.filter(({ id }) => !changed.has(id));
  rejectSameNumber([...untouched, ...changed.values()]);
  return {
    seats: dropBrokenLinks([...changed.values()], untouched),
    labels: input.labels.map(({ id, labelX, labelY }) => ({ id, labelX, labelY })),
  };
}

/** Tính cả chỗ đã ngưng dùng (BR-2). */
function rejectSameNumber(seats: SeatState[]): void {
  const numbers = new Set<number>();
  for (const { number } of seats) {
    if (numbers.has(number)) throw new SeatNumberTakenError(number);
    numbers.add(number);
  }
}

/**
 * Liền kề (BR-9) chỉ có nghĩa giữa hai chỗ đang dùng, cùng khu, và một chỗ chỉ ở bên phải một chỗ khác. Chuyển khu hoặc
 * ngưng dùng làm liên kết sai thì bỏ liên kết. Trả các chỗ đã sửa, kèm chỗ không sửa nhưng mất liên kết.
 */
function dropBrokenLinks(changed: SeatState[], untouched: SeatState[]): SeatState[] {
  const seats = new Map([...untouched, ...changed].map((seat) => [seat.id, seat]));
  const taken = new Set<string>();
  const isValid = (seat: SeatState) => {
    const right = seat.rightSeatId ? seats.get(seat.rightSeatId) : undefined;
    return (
      !!right &&
      right.id !== seat.id &&
      right.zoneId === seat.zoneId &&
      !right.retired &&
      !seat.retired &&
      !taken.has(right.id)
    );
  };
  // Chỗ vừa sửa được xét trước: liên kết người dùng mới chọn thắng liên kết cũ.
  const resolve = (seat: SeatState): SeatState => {
    if (!seat.rightSeatId) return seat;
    if (!isValid(seat)) return { ...seat, rightSeatId: null };
    taken.add(seat.rightSeatId);
    return seat;
  };
  const resolved = changed.map(resolve);
  const unlinked = untouched.map(resolve).filter((seat, index) => seat !== untouched[index]);
  return [...resolved, ...unlinked];
}

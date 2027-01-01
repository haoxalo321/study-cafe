import {
  type FloorPlanData,
  type SaveFloorPlanInput,
  SEAT_NUMBER_MAX,
  type SeatRow,
  type ZoneRow,
} from '@cafe/shared';
import { insideFloor, type Point } from './geometry';
import type { DrawnPlan, DrawnSeat } from './seat-mark';

/** Chỗ đang chỉnh. Phiên bản trống = chỗ vừa thêm. */
export type SeatInDraft = DrawnSeat & { version: string | null };

/** Những gì đã đổi so với sơ đồ đã lưu. Trống = chưa đổi gì. */
export interface FloorPlanDraft {
  seats: ReadonlyMap<string, SeatInDraft>;
  /** Mã chỗ ngưng dùng → phiên bản lúc bắt đầu sửa. */
  retired: ReadonlyMap<string, string>;
  /** Tên khu đã dời. */
  labels: ReadonlyMap<string, Point>;
}
export const EMPTY_DRAFT: FloorPlanDraft = { seats: new Map(), retired: new Map(), labels: new Map() };

/** Sơ đồ đang chỉnh: bản đã lưu cộng các thay đổi. */
export interface DraftPlan extends DrawnPlan {
  zones: ZoneRow[];
  seats: SeatInDraft[];
  retiredSeats: SeatRow[];
}

export const isChanged = ({ seats, retired, labels }: FloorPlanDraft) =>
  seats.size + retired.size + labels.size > 0;

const withEntry = <V>(map: ReadonlyMap<string, V>, id: string, value: V) => new Map(map).set(id, value);
const withoutEntry = <V>(map: ReadonlyMap<string, V>, id: string) =>
  new Map([...map].filter(([key]) => key !== id));

export function applyDraft(saved: FloorPlanData, draft: FloorPlanDraft): DraftPlan {
  const known = new Set(saved.seats.map(({ id }) => id));
  const added = [...draft.seats.values()].filter(({ id }) => !known.has(id));
  return {
    zones: saved.zones.map((zone) => {
      const label = draft.labels.get(zone.id);
      return label ? { ...zone, labelX: label.x, labelY: label.y } : zone;
    }),
    seatTypes: saved.seatTypes,
    seats: [...saved.seats.map((seat) => draft.seats.get(seat.id) ?? seat), ...added].filter(
      ({ id }) => !draft.retired.has(id),
    ),
    retiredSeats: saved.retiredSeats.filter(({ id }) => !draft.seats.has(id)),
  };
}

export const changeSeat = (
  draft: FloorPlanDraft,
  seat: SeatInDraft,
  change: Partial<DrawnSeat>,
): FloorPlanDraft => ({
  ...draft,
  seats: withEntry(draft.seats, seat.id, {
    ...seat,
    // Chuyển khu thì không còn liền kề với chỗ ở khu cũ (spec 06 BR-9).
    ...(change.zoneId && change.zoneId !== seat.zoneId ? { rightSeatId: null } : {}),
    ...change,
  }),
});

export const moveLabel = (draft: FloorPlanDraft, zoneId: string, to: Point): FloorPlanDraft => ({
  ...draft,
  labels: withEntry(draft.labels, zoneId, to),
});

/** Chỗ vừa thêm thì bỏ hẳn, chỗ đã lưu thì ngưng dùng. */
export function removeSeat(draft: FloorPlanDraft, { id, version }: SeatInDraft): FloorPlanDraft {
  const unlinked = [...withoutEntry(draft.seats, id)].map(
    ([key, seat]) => [key, seat.rightSeatId === id ? { ...seat, rightSeatId: null } : seat] as const,
  );
  return {
    ...draft,
    seats: new Map(unlinked),
    retired: version === null ? draft.retired : withEntry(draft.retired, id, version),
  };
}

/** Dùng lại một chỗ đã ngưng dùng, ở vị trí cũ. */
export const reuseSeat = (draft: FloorPlanDraft, seat: SeatRow): FloorPlanDraft =>
  changeSeat(draft, seat, {});

/** Số nhỏ nhất chưa dùng, kể cả số của chỗ đã ngưng dùng (BR-2). `undefined` = đã hết số. */
function nextNumber(seats: readonly DrawnSeat[]): number | undefined {
  const taken = new Set(seats.map(({ number }) => number));
  for (let number = 1; number <= SEAT_NUMBER_MAX; number++) if (!taken.has(number)) return number;
  return undefined;
}

/** Bề ngang của hình vẽ rộng nhất, bàn bệt. */
const NEW_SEAT_GAP = 90;

/** Chỗ mới giống chỗ `like`, đặt gần `near` và không đè lên chỗ khác. */
export function newSeat(
  plan: DraftPlan,
  saved: FloorPlanData,
  like: Pick<DrawnSeat, 'zoneId' | 'seatTypeId' | 'rotation'>,
  near: Point,
): SeatInDraft | undefined {
  const number = nextNumber([...plan.seats, ...saved.seats, ...saved.retiredSeats]);
  if (!number) return undefined;
  const at = { ...near };
  const covered = () => plan.seats.some(({ x, y }) => Math.hypot(x - at.x, y - at.y) < NEW_SEAT_GAP);
  while (covered()) at.x += NEW_SEAT_GAP;
  return {
    ...insideFloor(at),
    id: crypto.randomUUID(),
    version: null,
    number,
    zoneId: like.zoneId,
    seatTypeId: like.seatTypeId,
    rotation: like.rotation,
    rightSeatId: null,
    pauseReason: null,
  };
}

export const NumberProblem = { INVALID: 'invalid', TAKEN: 'taken' } as const;
export type NumberProblem = (typeof NumberProblem)[keyof typeof NumberProblem];

/** Số chỗ chưa dùng được: trống, hoặc trùng với chỗ khác kể cả chỗ đã ngưng dùng (BR-2). */
export function numberProblem(
  plan: DraftPlan,
  saved: FloorPlanData,
  { id, number }: SeatInDraft,
): NumberProblem | undefined {
  if (number < 1) return NumberProblem.INVALID;
  const shown = new Set(plan.seats.map((seat) => seat.id));
  const hidden = [...saved.seats, ...saved.retiredSeats].filter((seat) => !shown.has(seat.id));
  const taken = [...plan.seats, ...hidden].some((seat) => seat.id !== id && seat.number === number);
  return taken ? NumberProblem.TAKEN : undefined;
}

/** Nội dung gửi đi khi lưu: chỉ những gì đã đổi. */
export function toSaveInput(draft: FloorPlanDraft, saved: FloorPlanData): SaveFloorPlanInput {
  return {
    seats: [...draft.seats.values()],
    retired: [...draft.retired].map(([id, version]) => ({ id, version })),
    labels: saved.zones.flatMap(({ id, version }) => {
      const label = draft.labels.get(id);
      return label ? [{ id, version, labelX: label.x, labelY: label.y }] : [];
    }),
  };
}

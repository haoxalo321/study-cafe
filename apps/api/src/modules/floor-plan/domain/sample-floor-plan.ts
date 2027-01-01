import { type SeatTypeInput, SeatShape } from '@cafe/shared';

interface SampleZone {
  name: string;
  labelX: number;
  labelY: number;
}
export interface SampleSeat {
  number: number;
  zone: string;
  seatType: string;
  x: number;
  y: number;
  rotation: number;
  /** Số của chỗ liền kề bên phải. */
  right: number | null;
}
export interface SampleFloorPlan {
  zones: readonly SampleZone[];
  seatTypes: readonly SeatTypeInput[];
  seats: readonly SampleSeat[];
}

const ZONE = {
  SIDE: 'Dãy hông', // check-allow i18n-text: tên mẫu, chủ quán sửa được
  FRONT: 'Mặt tiền', // check-allow i18n-text: tên mẫu, chủ quán sửa được
  LONG_TABLE: 'Bàn dài', // check-allow i18n-text: tên mẫu, chủ quán sửa được
  WINDOW_LONG: 'Cửa sổ bàn dài', // check-allow i18n-text: tên mẫu, chủ quán sửa được
  WINDOW_MIDDLE: 'Cửa sổ giữa', // check-allow i18n-text: tên mẫu, chủ quán sửa được
  WINDOW_QUIET: 'Cửa sổ phòng yên tĩnh', // check-allow i18n-text: tên mẫu, chủ quán sửa được
  QUIET: 'Phòng yên tĩnh', // check-allow i18n-text: tên mẫu, chủ quán sửa được
  DECK: 'Bục gỗ', // check-allow i18n-text: tên mẫu, chủ quán sửa được
} as const;
// check-allow i18n-text: tên mẫu, chủ quán sửa được
const TYPE = { CHAIR: 'Ghế', STOOL: 'Ghế quầy', CARREL: 'Bàn vách ngăn', FLOOR: 'Bàn bệt' } as const;

const ZONES: SampleZone[] = [
  { name: ZONE.SIDE, labelX: 1050, labelY: 200 },
  { name: ZONE.FRONT, labelX: 1296, labelY: 698 },
  { name: ZONE.LONG_TABLE, labelX: 1030, labelY: 370 },
  { name: ZONE.WINDOW_LONG, labelX: 1042, labelY: 756 },
  { name: ZONE.WINDOW_MIDDLE, labelX: 624, labelY: 756 },
  { name: ZONE.WINDOW_QUIET, labelX: 56, labelY: 756 },
  { name: ZONE.QUIET, labelX: 56, labelY: 256 },
  { name: ZONE.DECK, labelX: 626, labelY: 127 },
];

const SEAT_TYPES: SeatTypeInput[] = [
  { name: TYPE.CHAIR, capacity: 1, shape: SeatShape.CHAIR },
  { name: TYPE.STOOL, capacity: 1, shape: SeatShape.STOOL },
  { name: TYPE.CARREL, capacity: 1, shape: SeatShape.CHAIR },
  { name: TYPE.FLOOR, capacity: 4, shape: SeatShape.FLOOR_TABLE },
];

/** Hướng người ngồi nhìn vào bàn. */
const FACING = { NORTH: 0, EAST: 90, SOUTH: 180 } as const;

/** Một dãy chỗ dọc theo một cạnh bàn, đánh số từ trái sang phải hoặc từ trên xuống. */
interface Row {
  zone: string;
  seatType?: string;
  count: number;
  x: number;
  y: number;
  /** Khoảng cách giữa hai chỗ. */
  step: number;
  rotation: number;
  /** Có vách ngăn hoặc là bàn riêng nên không tính là liền kề. */
  separate?: boolean;
}

/** Vị trí khớp với nền vẽ ở `apps/web/src/features/floor-plan/components/floor-background.svg`. */
const ROWS: Row[] = [
  { zone: ZONE.SIDE, seatType: TYPE.STOOL, count: 4, x: 1084, y: 140, step: 84, rotation: FACING.NORTH },
  { zone: ZONE.SIDE, count: 5, x: 1066, y: 250, step: 70, rotation: FACING.SOUTH },
  { zone: ZONE.FRONT, count: 8, x: 1466, y: 122, step: 96, rotation: FACING.EAST },
  { zone: ZONE.LONG_TABLE, count: 6, x: 1022, y: 424, step: 62, rotation: FACING.SOUTH },
  { zone: ZONE.LONG_TABLE, count: 6, x: 1022, y: 632, step: 62, rotation: FACING.NORTH },
  { zone: ZONE.WINDOW_LONG, count: 6, x: 1078, y: 812, step: 62, rotation: FACING.SOUTH },
  { zone: ZONE.WINDOW_MIDDLE, count: 5, x: 664, y: 812, step: 72, rotation: FACING.SOUTH },
  { zone: ZONE.WINDOW_QUIET, count: 6, x: 106, y: 812, step: 82, rotation: FACING.SOUTH },
  ...[91, 301].flatMap((x) =>
    [
      { y: 312, rotation: FACING.SOUTH },
      { y: 530, rotation: FACING.NORTH },
    ].map((side) => ({
      zone: ZONE.QUIET,
      seatType: TYPE.CARREL,
      count: 3,
      x,
      step: 62,
      separate: true,
      ...side,
    })),
  ),
  ...[666, 551].map((x) => ({
    zone: ZONE.DECK,
    seatType: TYPE.FLOOR,
    count: 1,
    x,
    y: 212,
    step: 0,
    rotation: FACING.NORTH,
  })),
];

function seatsOf(rows: Row[]): SampleSeat[] {
  const seats: SampleSeat[] = [];
  for (const { zone, seatType = TYPE.CHAIR, count, x, y, step, rotation, separate } of rows) {
    const first = seats.length + 1;
    const last = first + count - 1;
    // Nhìn về phía nam thì bên phải là hướng tây, tức số nhỏ hơn.
    const toRight = rotation === FACING.SOUTH ? -1 : 1;
    const isColumn = rotation === FACING.EAST;
    for (let index = 0; index < count; index++) {
      const number = first + index;
      const right = number + toRight;
      seats.push({
        number,
        zone,
        seatType,
        x: isColumn ? x : x + index * step,
        y: isColumn ? y + index * step : y,
        rotation,
        right: !separate && right >= first && right <= last ? right : null,
      });
    }
  }
  return seats;
}

/** Sơ đồ mẫu 60 chỗ theo bản vẽ `docs/design/floor-plan.svg`, để chủ quán bắt đầu rồi tự sửa (spec 06 §5). */
export const SAMPLE_FLOOR_PLAN: SampleFloorPlan = {
  zones: ZONES,
  seatTypes: SEAT_TYPES,
  seats: seatsOf(ROWS),
};

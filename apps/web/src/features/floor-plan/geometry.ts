import { FLOOR_HEIGHT, FLOOR_WIDTH } from '@cafe/shared';

export interface Point {
  x: number;
  y: number;
}
export interface Box extends Point {
  width: number;
  height: number;
}

/** Cạnh của một chỗ trên khung vẽ. */
export const SEAT_SIZE = 46;
/** Hai chỗ kề nhau trên bản vẽ cách nhau 62, nên vùng nhấn rộng tối đa chừng này mà không đè lên nhau. */
export const SEAT_HIT_SIZE = 62;
/** Vùng nhấn tối thiểu khi phóng to một khu (spec 06 §5). */
const TOUCH_SIZE_PX = 44;
/** Số điểm ảnh tối thiểu cho một đơn vị của khung vẽ, để vùng nhấn đủ lớn. */
export const ZOOMED_MIN_SCALE = TOUCH_SIZE_PX / SEAT_HIT_SIZE;
/** Xem cả quán: số chỗ vẫn đọc được. */
export const OVERVIEW_MIN_SCALE = 0.455;

const ZONE_PADDING = 50;
const ZONE_MIN: Pick<Box, 'width' | 'height'> = { width: 380, height: 240 };

export const WHOLE_FLOOR: Box = { x: 0, y: 0, width: FLOOR_WIDTH, height: FLOOR_HEIGHT };

/** Khung nhìn vừa đủ chứa các chỗ của một khu. */
export function boxAround(points: readonly Point[]): Box {
  if (points.length === 0) return WHOLE_FLOOR;
  const range = (values: number[], min: number) => {
    const [low, high] = [Math.min(...values), Math.max(...values)];
    const size = Math.max(high - low + 2 * ZONE_PADDING, min);
    return { start: (low + high - size) / 2, size };
  };
  const across = range(
    points.map(({ x }) => x),
    ZONE_MIN.width,
  );
  const down = range(
    points.map(({ y }) => y),
    ZONE_MIN.height,
  );
  return { x: across.start, y: down.start, width: across.size, height: down.size };
}

/** Khu sát mép quán thì canh khung nhìn vào mép đó, để chỗ thừa hiện phần còn lại của quán thay vì khoảng trống. */
export function alignmentOf(view: Box): string {
  const center = centerOf(view);
  const side = (value: number, size: number) =>
    value < size / 3 ? 'Min' : value > (size * 2) / 3 ? 'Max' : 'Mid';
  return `x${side(center.x, FLOOR_WIDTH)}Y${side(center.y, FLOOR_HEIGHT)} meet`;
}

export const centerOf = ({ x, y, width, height }: Box): Point => ({ x: x + width / 2, y: y + height / 2 });

/** Hướng của từng phím mũi tên trên khung vẽ. */
const ARROWS: Readonly<Record<string, Point>> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};
export const arrowDirection = (key: string): Point | undefined => ARROWS[key];

/** Chỗ gần nhất theo một hướng. Lệch sang bên bị tính xa gấp đôi, để mũi tên phải ưu tiên chỗ cùng hàng. */
export function nearestInDirection<T extends Point>(
  from: Point,
  others: readonly T[],
  direction: Point,
): T | undefined {
  let nearest: T | undefined;
  let shortest = Infinity;
  for (const other of others) {
    const [dx, dy] = [other.x - from.x, other.y - from.y];
    const along = dx * direction.x + dy * direction.y;
    if (along <= 0) continue;
    const distance = along + 2 * Math.abs(dx * direction.y - dy * direction.x);
    if (distance < shortest) [nearest, shortest] = [other, distance];
  }
  return nearest;
}

const limit = (value: number, max: number) => Math.min(Math.max(Math.round(value), 0), max);
/** Database chỉ nhận số nguyên trong khung vẽ. */
export const insideFloor = ({ x, y }: Point): Point => ({
  x: limit(x, FLOOR_WIDTH),
  y: limit(y, FLOOR_HEIGHT),
});

const SNAP_DISTANCE = 7;
/** Gần thẳng hàng hoặc thẳng cột với chỗ khác thì cho thẳng hẳn. */
export function alignWith(point: Point, others: readonly Point[]): Point {
  const snap = (value: number, candidates: number[]) => {
    const close = candidates.filter((candidate) => Math.abs(candidate - value) <= SNAP_DISTANCE);
    return close.sort((a, b) => Math.abs(a - value) - Math.abs(b - value))[0] ?? value;
  };
  return {
    x: snap(
      point.x,
      others.map(({ x }) => x),
    ),
    y: snap(
      point.y,
      others.map(({ y }) => y),
    ),
  };
}

/** Vị trí con trỏ trên màn hình → vị trí trên khung vẽ. */
export function toFloorPoint(svg: SVGSVGElement, event: { clientX: number; clientY: number }): Point {
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  return { x, y };
}

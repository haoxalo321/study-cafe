'use client';

import { FLOOR_HEIGHT, FLOOR_WIDTH } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type PointerEvent, type SyntheticEvent, useMemo, useRef, useState } from 'react';
import { EdgeFades } from '@/components/common/edge-fades';
import { useScrollEdges } from '@/lib/hooks/use-scroll-edges';
import { cn } from '@/lib/utils';
import {
  alignmentOf,
  alignWith,
  arrowDirection,
  type Box,
  insideFloor,
  nearestInDirection,
  OVERVIEW_MIN_SCALE,
  type Point,
  toFloorPoint,
  WHOLE_FLOOR,
  ZOOMED_MIN_SCALE,
} from '../geometry';
import { useSeatLabel } from '../hooks/use-seat-label';
import { useSeatsInView } from '../hooks/use-seats-in-view';
import { byId, type DrawnPlan, type SeatMark } from '../seat-mark';
import background from './floor-background.svg';
import { SeatGlyph } from './seat-shape';

/** Một lần nhấn phím mũi tên khi chỉnh sửa. Giữ Shift để dời từng chút. */
const KEY_STEP = 10;
const KEY_STEP_FINE = 1;

const LABEL_FONT_SIZE = 20;
const LABEL_HEIGHT = 32;
/** Bề rộng ước lượng của tên khu: chữ nằm giữa nên lệch một chút không thấy. */
const labelWidth = (name: string) => name.length * LABEL_FONT_SIZE * 0.56 + 28;

/** Chữ cố định của nền, tách khỏi hình để dịch được. */
const PLACES = [
  { key: 'entrance', x: 966, y: 30, rotation: 0, anchor: 'start' },
  { key: 'counter', x: 887, y: 408, rotation: 0, anchor: 'middle' },
  { key: 'street', x: 1595, y: 480, rotation: -90, anchor: 'middle' },
] as const;

const Draggable = { SEAT: 'seat', ZONE: 'zone' } as const;
type Draggable = (typeof Draggable)[keyof typeof Draggable];
interface Target {
  kind: Draggable;
  id: string;
}

function targetOf(event: SyntheticEvent): Target | undefined {
  const { seat, zone } =
    (event.target as Element).closest<SVGElement>('[data-seat],[data-zone]')?.dataset ?? {};
  if (seat) return { kind: Draggable.SEAT, id: seat };
  return zone ? { kind: Draggable.ZONE, id: zone } : undefined;
}

const contains = (box: Box, { x, y }: Point) =>
  x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;

/** Chế độ chỉnh sửa: kéo hoặc dùng phím mũi tên để dời chỗ, dời tên khu. */
export interface MapEditing {
  moveSeat: (id: string, to: Point) => void;
  moveZone: (id: string, to: Point) => void;
}

/**
 * Sơ đồ quán (spec 06 §4). Không biết gì về giữ chỗ: trạng thái do tính năng đang dùng truyền vào bằng `marks`.
 * Bàn phím: Tab vào sơ đồ, mũi tên sang chỗ gần nhất, Enter để mở.
 */
export function FloorMap({
  plan,
  view = WHOLE_FLOOR,
  marks,
  dimmed,
  selectedIds,
  highlightedIds,
  restLabel,
  onSelect,
  onZoneSelect,
  editing,
}: {
  plan: DrawnPlan;
  view?: Box;
  marks?: ReadonlyMap<string, SeatMark>;
  /** Các chỗ làm mờ đi khi đang làm nổi một loại trạng thái. */
  dimmed?: (seatId: string) => boolean;
  selectedIds?: ReadonlySet<string>;
  /** Các chỗ đang làm nổi: màn hẹp thì cuộn đến. */
  highlightedIds?: ReadonlySet<string>;
  /** Câu cho chỗ không có trạng thái nào. */
  restLabel?: string;
  onSelect: (seatId: string) => void;
  onZoneSelect?: (zoneId: string) => void;
  editing?: MapEditing;
}) {
  const t = useTranslations('floor-plan');
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<(Target & { offset: Point }) | null>(null);
  const [active, setActive] = useState<string>();
  const { scroller, setScroller, canLeft, canRight } = useScrollEdges();
  useSeatsInView(scroller, highlightedIds ?? selectedIds, view);
  const seatTypes = useMemo(() => byId(plan.seatTypes), [plan.seatTypes]);
  const labelOf = useSeatLabel(plan);
  const zoomed = view !== WHOLE_FLOOR;
  const reachable = zoomed ? plan.seats.filter((seat) => contains(view, seat)) : plan.seats;
  const tabStop = reachable.find(({ id }) => id === active) ?? reachable[0];
  const minScale = zoomed ? ZOOMED_MIN_SCALE : OVERVIEW_MIN_SCALE;

  const positionOf = ({ kind, id }: Target): Point | undefined => {
    if (kind === Draggable.SEAT) return plan.seats.find((seat) => seat.id === id);
    const zone = plan.zones.find((row) => row.id === id);
    return zone && { x: zone.labelX, y: zone.labelY };
  };

  function move({ kind, id }: Target, to: Point) {
    const change = kind === Draggable.SEAT ? editing?.moveSeat : editing?.moveZone;
    change?.(id, insideFloor(to));
  }

  function onKeyDown(event: KeyboardEvent) {
    const target = targetOf(event);
    if (!target) return;
    const direction = arrowDirection(event.key);
    if (direction) {
      event.preventDefault();
      const from = positionOf(target);
      if (!from) return;
      if (editing) {
        const step = event.shiftKey ? KEY_STEP_FINE : KEY_STEP;
        move(target, { x: from.x + direction.x * step, y: from.y + direction.y * step });
        return;
      }
      const next = nearestInDirection(from, reachable, direction);
      if (next) svg.current?.querySelector<SVGElement>(`[data-seat="${next.id}"]`)?.focus();
      return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && target.kind === Draggable.SEAT) {
      event.preventDefault();
      onSelect(target.id);
    }
  }

  function onPointerDown(event: PointerEvent<SVGSVGElement>) {
    const target = editing && event.button === 0 ? targetOf(event) : undefined;
    const from = target && positionOf(target);
    if (!from) return;
    const pointer = toFloorPoint(event.currentTarget, event);
    drag.current = { ...target, offset: { x: from.x - pointer.x, y: from.y - pointer.y } };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (target.kind === Draggable.SEAT) onSelect(target.id);
  }

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const held = drag.current;
    if (!held) return;
    const pointer = toFloorPoint(event.currentTarget, event);
    const to = { x: pointer.x + held.offset.x, y: pointer.y + held.offset.y };
    const others = held.kind === Draggable.SEAT ? plan.seats.filter(({ id }) => id !== held.id) : [];
    move(held, alignWith(to, others));
  }

  function onClick(event: SyntheticEvent) {
    // Khi chỉnh sửa, chỗ được chọn ngay lúc nhấn xuống để kéo.
    const target = editing ? undefined : targetOf(event);
    if (target?.kind === Draggable.SEAT) onSelect(target.id);
    else if (target) onZoneSelect?.(target.id);
  }

  return (
    <div className="relative">
      <EdgeFades scroller={scroller} canLeft={canLeft} canRight={canRight} />
      <div ref={setScroller} data-scroll-x className="overflow-x-auto">
        <svg
          ref={svg}
          role="group"
          aria-label={t('title')}
          preserveAspectRatio={alignmentOf(view)}
          viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
          style={{
            minWidth: view.width * minScale,
            minHeight: zoomed ? view.height * minScale : undefined,
            ['--view-ratio' as string]: view.width / view.height,
          }}
          className="bg-canvas block aspect-(--view-ratio) w-full md:aspect-5/3 md:max-h-[max(26rem,calc(100dvh-21.5rem))]"
          onClick={onClick}
          onKeyDown={onKeyDown}
          onFocus={(event) => setActive(targetOf(event)?.id)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <image href={background.src} width={FLOOR_WIDTH} height={FLOOR_HEIGHT} />
          {PLACES.map(({ key, x, y, rotation, anchor }) => (
            <text
              key={key}
              transform={`translate(${x} ${y}) rotate(${rotation})`}
              textAnchor={anchor}
              className="fill-accent-foreground pointer-events-none text-[18px] font-semibold select-none"
            >
              {t(`place.${key}`)}
            </text>
          ))}
          {editing && <Links plan={plan} />}
          {plan.zones.map(({ id, name, labelX, labelY }) => (
            <g
              key={id}
              data-zone={id}
              transform={`translate(${labelX} ${labelY})`}
              className={cn('group/zone outline-none', editing ? 'cursor-move touch-none' : 'cursor-zoom-in')}
              // Ngoài chế độ chỉnh sửa, ô chọn khu phía trên làm cùng việc này bằng bàn phím.
              {...(editing
                ? { role: 'button', tabIndex: 0, 'aria-label': t('edit.zoneLabel', { name }) }
                : {})}
            >
              <rect
                y={-LABEL_HEIGHT / 2}
                width={labelWidth(name)}
                height={LABEL_HEIGHT}
                rx={LABEL_HEIGHT / 2}
                strokeWidth={3}
                className="fill-canvas group-hover/zone:stroke-ring/50 group-focus-visible/zone:stroke-foreground stroke-transparent"
              />
              <text
                x={labelWidth(name) / 2}
                y={LABEL_FONT_SIZE * 0.35}
                textAnchor="middle"
                className="fill-accent-foreground text-[20px] font-bold select-none"
              >
                {name}
              </text>
            </g>
          ))}
          {plan.seats.map((seat) => {
            const type = seatTypes.get(seat.seatTypeId);
            return (
              type && (
                <SeatGlyph
                  key={seat.id}
                  seat={seat}
                  shape={type.shape}
                  label={labelOf(seat, marks?.get(seat.id)?.label ?? restLabel)}
                  mark={marks?.get(seat.id)}
                  selected={selectedIds?.has(seat.id) ?? false}
                  dimmed={dimmed?.(seat.id) ?? false}
                  focusable={!!editing || seat.id === tabStop?.id}
                  draggable={!!editing}
                />
              )
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/** Đường nối các chỗ liền kề, chỉ hiện khi chỉnh sửa (spec 06 BR-9). */
function Links({ plan }: { plan: DrawnPlan }) {
  const seats = byId(plan.seats);
  const lines = plan.seats.flatMap(({ x, y, rightSeatId }) => {
    const right = rightSeatId && seats.get(rightSeatId);
    return right ? [`M${x} ${y}L${right.x} ${right.y}`] : [];
  });
  return (
    <path d={lines.join('')} strokeWidth={8} strokeLinecap="round" className="stroke-info/70 fill-none" />
  );
}

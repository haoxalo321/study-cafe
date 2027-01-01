import { SeatShape } from '@cafe/shared';
import { Ban } from 'lucide-react';
import { memo } from 'react';
import { Tone } from '@/components/common/status-badge';
import { cn } from '@/lib/utils';
import { SEAT_HIT_SIZE, SEAT_SIZE } from '../geometry';
import type { DrawnSeat, SeatMark } from '../seat-mark';

const HALF = SEAT_SIZE / 2;
const BADGE_RADIUS = 12;
const ICON_SIZE = 15;

/** Nền và viền của chỗ, chữ số, nhãn góc theo sắc thái. */
const TONE_LOOK: Record<Tone, { body: string; text: string; badge: string }> = {
  [Tone.NEUTRAL]: {
    body: 'fill-muted stroke-muted-foreground',
    text: 'fill-muted-foreground',
    badge: 'fill-muted-foreground',
  },
  [Tone.INFO]: { body: 'fill-info stroke-card', text: 'fill-card', badge: 'fill-info' },
  [Tone.WARNING]: { body: 'fill-warning-soft stroke-warning', text: 'fill-warning', badge: 'fill-warning' },
  [Tone.SUCCESS]: { body: 'fill-success stroke-card', text: 'fill-card', badge: 'fill-success' },
  [Tone.DANGER]: { body: 'fill-destructive stroke-card', text: 'fill-card', badge: 'fill-destructive' },
};
const PLAIN_LOOK = { body: 'fill-card stroke-input', text: 'fill-foreground' };

/** Phần dưới mặt ghế: lưng ghế quay ra ngoài bàn, đế ghế quầy, mặt bàn bệt và hai đệm ngồi. */
function Furniture({ shape }: { shape: SeatShape }) {
  if (shape === SeatShape.STOOL) return <circle r={HALF + 6} className="fill-foreground/80" />;
  if (shape === SeatShape.FLOOR_TABLE)
    return (
      <>
        {[-64, 38].map((y) => (
          <rect
            key={y}
            x={-16}
            y={y}
            width={32}
            height={26}
            rx={8}
            className="fill-info-soft stroke-info/40"
          />
        ))}
        <rect
          x={-40}
          y={-36}
          width={80}
          height={72}
          rx={9}
          className="fill-brand stroke-input"
          strokeWidth={2}
        />
      </>
    );
  return (
    <path
      d={`M${4 - HALF} ${HALF - 5}q0 13 13 13h${SEAT_SIZE - 34}q13 0 13-13`}
      className="stroke-primary fill-none"
      strokeWidth={7}
      strokeLinecap="round"
    />
  );
}

/** Một chỗ trên sơ đồ. Vẽ lại đúng chỗ vừa đổi: sơ đồ có thể có hàng trăm chỗ. */
export const SeatGlyph = memo(function SeatGlyph({
  seat,
  shape,
  label,
  mark,
  selected,
  dimmed,
  focusable,
  draggable,
}: {
  seat: DrawnSeat;
  shape: SeatShape;
  /** Câu đầy đủ cho trình đọc màn hình. */
  label: string;
  mark?: SeatMark;
  selected: boolean;
  dimmed: boolean;
  /** Cả sơ đồ chỉ có một điểm dừng của phím Tab. */
  focusable: boolean;
  draggable: boolean;
}) {
  const { body, text } = mark ? TONE_LOOK[mark.tone] : PLAIN_LOOK;
  const Icon = mark?.icon ?? Ban;
  return (
    <g
      role="button"
      tabIndex={focusable ? 0 : -1}
      aria-label={label}
      aria-pressed={selected}
      data-seat={seat.id}
      transform={`translate(${seat.x} ${seat.y})`}
      className={cn(
        'group/seat outline-none transition-opacity motion-reduce:transition-none',
        draggable ? 'cursor-move touch-none' : 'cursor-pointer',
        dimmed && 'opacity-25',
      )}
    >
      <title>{label}</title>
      <rect
        x={-SEAT_HIT_SIZE / 2}
        y={-SEAT_HIT_SIZE / 2}
        width={SEAT_HIT_SIZE}
        height={SEAT_HIT_SIZE}
        className="fill-transparent"
      />
      <g transform={`rotate(${seat.rotation})`}>
        <Furniture shape={shape} />
      </g>
      <rect
        x={-HALF - 7}
        y={-HALF - 7}
        width={SEAT_SIZE + 14}
        height={SEAT_SIZE + 14}
        rx={19}
        strokeWidth={4}
        className={cn(
          'fill-none stroke-transparent group-hover/seat:stroke-ring/50 group-focus-visible/seat:stroke-foreground',
          selected && 'fill-sidebar-heading/60 stroke-ring',
        )}
      />
      <rect
        x={-HALF}
        y={3 - HALF}
        width={SEAT_SIZE}
        height={SEAT_SIZE}
        rx={14}
        className="fill-foreground/25"
      />
      <rect
        x={-HALF}
        y={-HALF}
        width={SEAT_SIZE}
        height={SEAT_SIZE}
        rx={14}
        strokeWidth={2.5}
        strokeDasharray={seat.pauseReason === null ? undefined : '6 4'}
        className={body}
      />
      <text
        y={mark?.caption ? 1 : 8}
        textAnchor="middle"
        className={cn('pointer-events-none text-[22px] font-bold tabular-nums select-none', text)}
      >
        {seat.number || '?'}
      </text>
      {mark?.caption && (
        <text
          y={16}
          textAnchor="middle"
          className={cn('pointer-events-none text-[13px] font-semibold tabular-nums select-none', text)}
        >
          {mark.caption}
        </text>
      )}
      {mark && (
        <g transform={`translate(${HALF - 1} ${1 - HALF})`}>
          <circle
            r={BADGE_RADIUS}
            strokeWidth={2}
            className={cn('stroke-card', TONE_LOOK[mark.tone].badge)}
          />
          <Icon
            x={-ICON_SIZE / 2}
            y={-ICON_SIZE / 2}
            width={ICON_SIZE}
            height={ICON_SIZE}
            strokeWidth={2.75}
            className="stroke-card"
            aria-hidden
          />
        </g>
      )}
    </g>
  );
});

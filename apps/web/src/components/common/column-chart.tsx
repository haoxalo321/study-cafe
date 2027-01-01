import { Tone, TONE_DOT } from '@/components/common/status-badge';
import { cn } from '@/lib/utils';

const MAX_LABELLED = 12;
/** Biểu đồ dày: một nhãn dưới trục cho mỗi chừng này cột, tính từ cột cuối. */
const LABEL_EVERY = 7;

export interface Column {
  key: string;
  /** Nhãn ngắn dưới cột, vd "T1". */
  label: string;
  /** Tên đầy đủ cho trình đọc màn hình, vd "Tháng 1/2026". */
  name: string;
  value: number;
  /** Cột của thời điểm hiện tại, có nền riêng. Chỉ dùng ở biểu đồ dày. */
  isNow?: boolean;
}

/**
 * Cột theo thời gian cho MỘT chỉ số. Hai chỉ số khác cỡ thì đặt hai biểu đồ cạnh nhau, không dùng hai trục
 * (docs/research/system-overview.md). Đến 12 cột: số ghi ngay trên cột nên không cần trục, không cần rê chuột mới thấy.
 * Nhiều hơn (tối đa 31): chỉ ghi số của cột cao nhất và vài nhãn dưới trục, cột khác hiện tên và số khi rê chuột.
 */
export function ColumnChart({
  columns,
  label,
  tone,
  labelEvery = LABEL_EVERY,
}: {
  columns: readonly Column[];
  label: string;
  /** Biểu đồ dày: bao nhiêu cột thì ghi một nhãn. */
  labelEvery?: number;
  /** Chỉ số mang ý nghĩa tốt, xấu (vd không thành công); mặc định màu chính. */
  tone?: Tone;
}) {
  const max = Math.max(1, ...columns.map((c) => c.value));
  const color = tone ? TONE_DOT[tone] : 'bg-primary';
  if (columns.length > MAX_LABELLED)
    return <DenseColumns {...{ columns, label, max, color, labelEvery }} tone={tone} />;
  return (
    <ol aria-label={label} className="flex h-44 items-stretch gap-1 sm:gap-2">
      {columns.map(({ key, label: short, name, value }) => (
        <li key={key} className="flex min-w-0 flex-1 flex-col items-center">
          <span className="sr-only">{`${name}: ${value}`}</span>
          <div aria-hidden className="flex w-full flex-1 flex-col items-center justify-end border-b">
            <span className={cn('mb-1 text-xs tabular-nums', value === 0 && 'text-muted-foreground')}>
              {value}
            </span>
            <div
              data-slot={tone && 'tone-dot'}
              data-tone={tone}
              className={cn('w-full max-w-6 rounded-t', color)}
              // Chừa chỗ cho số trên cột cao nhất; có dữ liệu thì cột thấp nhất vẫn nhìn thấy.
              style={{ height: value === 0 ? 0 : `max(3px, ${(value / max) * 82}%)` }}
            />
          </div>
          <span aria-hidden className="text-muted-foreground mt-1.5 text-xs">
            {short}
          </span>
        </li>
      ))}
    </ol>
  );
}

function DenseColumns({
  columns,
  label,
  max,
  color,
  labelEvery,
  tone,
}: {
  columns: readonly Column[];
  label: string;
  max: number;
  color: string;
  labelEvery: number;
  tone?: Tone;
}) {
  const last = columns.length - 1;
  const peak = columns.findIndex((c) => c.value === max);
  return (
    <ol aria-label={label} className="flex h-44 items-stretch">
      {columns.map(({ key, label: short, name, value, isNow }, i) => (
        <li key={key} className="group relative flex min-w-0 flex-1 flex-col items-center">
          <span className="sr-only">{`${name}: ${value}`}</span>
          <div
            aria-hidden
            className={cn(
              'group-hover:bg-muted/60 flex w-full flex-1 flex-col items-center justify-end border-b px-px',
              isNow && 'bg-primary/10',
            )}
          >
            {i === peak && <span className="mb-1 text-xs tabular-nums">{value}</span>}
            <div
              data-slot={tone && 'tone-dot'}
              data-tone={tone}
              className={cn('w-full max-w-6 rounded-t', color)}
              style={{ height: value === 0 ? 0 : `max(3px, ${(value / max) * 82}%)` }}
            />
          </div>
          <span aria-hidden className="text-muted-foreground mt-1.5 h-4 w-0 text-xs">
            {(last - i) % labelEvery === 0 && (
              <span
                className={cn(
                  'absolute whitespace-nowrap',
                  i === last ? 'right-0' : '-translate-x-1/2',
                  isNow && 'text-foreground font-semibold',
                )}
              >
                {short}
              </span>
            )}
          </span>
          <span
            aria-hidden
            className={cn(
              'bg-popover text-popover-foreground pointer-events-none absolute -top-2 z-10 hidden rounded-md border px-2 py-1 text-xs whitespace-nowrap shadow-sm group-hover:block',
              i < columns.length / 3 ? 'left-0' : i > (columns.length * 2) / 3 ? 'right-0' : '',
            )}
          >
            {name}: <strong className="font-semibold tabular-nums">{value}</strong>
          </span>
        </li>
      ))}
    </ol>
  );
}

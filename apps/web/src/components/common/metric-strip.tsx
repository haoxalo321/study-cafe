import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CountValue, hasCount } from '@/components/common/count-value';

export interface Metric {
  label: string;
  /** `undefined` = đang tải (khung xám), `null` = không lấy được. */
  value: ReactNode;
  /** Dòng phụ nhỏ dưới số (vd "2 ca"). */
  sub?: ReactNode;
  /** Có link → số màu xanh + mũi tên, mở danh sách đã lọc. Số 0 → không thành link (danh sách chắc chắn trống). */
  href?: string;
}

/**
 * Dải chỉ số gọn: mỗi ô nhãn nhỏ + số đậm (+ dòng phụ), ngăn bằng đường kẻ mảnh, tự xuống hàng khi hẹp.
 * Nhãn, số, dòng phụ của các ô cùng hàng thẳng nhau dù nhãn dài hai dòng hay ô không có dòng phụ.
 * Dùng thay cho thẻ số liệu cỡ lớn trong một khối (số nhỏ không cần thẻ to) và thay câu dồn nhiều chỉ số nối bằng "·".
 */
export function MetricStrip({ items }: { items: Metric[] }) {
  return (
    // Viền trong bằng border phải/dưới của từng ô + lề âm 1px. Dạng lưới để số ở các hàng thẳng cột.
    <div className="overflow-hidden rounded-xl border">
      <dl className="-mr-px -mb-px grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]">
        {items.map(({ label, value, sub, href }) => (
          <div
            key={label}
            className="row-span-3 grid min-w-0 grid-rows-subgrid gap-0 border-r border-b px-4 py-3"
          >
            <dt className="text-muted-foreground text-xs font-medium">{label}</dt>
            <dd className="mt-1">
              {href && hasCount(value) && value !== 0 ? (
                <Link
                  href={href}
                  className="text-primary group inline-flex items-center gap-0.5 text-xl font-semibold tabular-nums underline-offset-4 hover:underline"
                >
                  {value}
                  <ChevronRight
                    className="size-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              ) : (
                <span className="text-xl font-semibold tabular-nums">
                  <CountValue value={value} />
                </span>
              )}
            </dd>
            {sub && <dd className="text-muted-foreground text-xs">{sub}</dd>}
          </div>
        ))}
      </dl>
    </div>
  );
}

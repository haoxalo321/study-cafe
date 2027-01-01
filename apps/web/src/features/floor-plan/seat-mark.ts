import type { FloorPlanData, SeatRow } from '@cafe/shared';
import type { LucideIcon } from 'lucide-react';
import type { Tone } from '@/components/common/status-badge';

/** Trạng thái vẽ lên một chỗ. Luôn có biểu tượng và chữ, không chỉ có màu (spec 06 BR-7). */
export interface SeatMark {
  tone: Tone;
  icon: LucideIcon;
  /** Câu cho trình đọc màn hình và khi rê chuột, ví dụ "Đã giữ 19:00–21:00". */
  label: string;
  /** Chữ ngắn dưới số chỗ, ví dụ "19:00". */
  caption?: string;
}

/** Một loại trạng thái ở phần chú thích: nhấn để làm nổi các chỗ thuộc loại đó. */
export interface SeatGroup {
  key: string;
  label: string;
  tone: Tone;
  icon?: LucideIcon;
  seatIds: ReadonlySet<string>;
}

/** Chỗ trên bản vẽ. Chỗ vừa thêm lúc chỉnh sửa chưa có phiên bản. */
export type DrawnSeat = Omit<SeatRow, 'version'>;
export type DrawnPlan = Pick<FloorPlanData, 'zones' | 'seatTypes'> & { seats: readonly DrawnSeat[] };

export const byId = <T extends { id: string }>(rows: readonly T[]): ReadonlyMap<string, T> =>
  new Map(rows.map((row) => [row.id, row]));

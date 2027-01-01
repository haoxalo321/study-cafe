import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const FADE = 'pointer-events-none absolute inset-y-0 z-10 flex w-12 items-center to-transparent';
/** Mỗi lần nhấn mũi tên cuộn chừng này bề rộng khung, chừa lại một phần để không mất mạch đọc. */
const SCROLL_STEP = 0.7;

/**
 * Lớp mờ ở mép vùng cuộn ngang = còn nội dung khuất phía đó. Đặt trong khung `relative` bọc vùng cuộn,
 * trạng thái lấy từ `useScrollEdges`. Dùng chuột thì có thêm nút mũi tên để cuộn (chuột thường không cuộn ngang được);
 * bàn phím đã tới được từng mục nên nút không nhận focus. `className` đổi màu nền mờ khi vùng cuộn không nằm trên nền trang.
 */
export function EdgeFades({
  scroller,
  canLeft,
  canRight,
  className = 'from-canvas',
}: {
  /** Có = kèm nút mũi tên. Vùng cuộn đã có nút riêng (bảng ứng viên) thì bỏ. */
  scroller?: HTMLElement | null;
  canLeft: boolean;
  canRight: boolean;
  className?: string;
}) {
  const arrow = (Icon: typeof ChevronLeft, direction: 1 | -1) =>
    scroller && (
      <button
        type="button"
        tabIndex={-1}
        onClick={() =>
          scroller.scrollBy({ left: direction * scroller.clientWidth * SCROLL_STEP, behavior: 'smooth' })
        }
        className="bg-card text-muted-foreground hover:text-foreground pointer-events-auto grid size-7 place-items-center rounded-full border shadow-sm transition-colors pointer-coarse:hidden"
      >
        <Icon className="size-4" />
      </button>
    );
  return (
    <>
      {canLeft && (
        <div aria-hidden className={cn(FADE, 'left-0 justify-start bg-gradient-to-r', className)}>
          {arrow(ChevronLeft, -1)}
        </div>
      )}
      {canRight && (
        <div aria-hidden className={cn(FADE, 'right-0 justify-end bg-gradient-to-l', className)}>
          {arrow(ChevronRight, 1)}
        </div>
      )}
    </>
  );
}

import { useEffect } from 'react';
import type { Box } from '../geometry';

/**
 * Màn hẹp: cuộn ngang sơ đồ đến các chỗ vừa được chọn hoặc đang làm nổi, khi chúng nằm ngoài phần đang nhìn thấy. Các chỗ
 * cách nhau quá xa thì cuộn đến chỗ đầu tiên.
 */
export function useSeatsInView(
  scroller: HTMLElement | null,
  seatIds: ReadonlySet<string> | undefined,
  view: Box,
) {
  const key = [...(seatIds ?? [])].join();
  useEffect(() => {
    if (!scroller || !key) return;
    const reveal = () => {
      const frame = scroller.getBoundingClientRect();
      const boxes = key
        .split(',')
        .flatMap((id) => scroller.querySelector(`[data-seat="${id}"]`)?.getBoundingClientRect() ?? []);
      const [first] = boxes;
      if (frame.width === 0 || !first) return;
      let left = Math.min(...boxes.map((box) => box.left));
      let right = Math.max(...boxes.map((box) => box.right));
      if (right - left > frame.width) ({ left, right } = first);
      if (left >= frame.left && right <= frame.right) return;
      scroller.scrollBy({ left: (left + right - frame.left - frame.right) / 2 });
    };
    // Sơ đồ đang ẩn ở thẻ khác: chờ đến lúc hiển thị.
    const observer = new ResizeObserver(reveal);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [scroller, key, view]);
}

'use client';

import { useEffect, useState } from 'react';

/** Sai số làm tròn khi so vị trí cuộn với mép. */
const EDGE_SLACK_PX = 1;

/**
 * Vùng cuộn ngang còn nội dung khuất bên trái / phải không — để hiện dấu hiệu (`EdgeFades`).
 * macOS và điện thoại ẩn thanh cuộn, nên thiếu dấu hiệu thì người dùng không biết còn nội dung.
 * Gắn `setScroller` vào `ref` của phần tử cuộn.
 */
export function useScrollEdges<T extends HTMLElement = HTMLDivElement>() {
  const [scroller, setScroller] = useState<T | null>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  useEffect(() => {
    if (!scroller) return;
    const update = () => {
      setCanLeft(scroller.scrollLeft > EDGE_SLACK_PX);
      setCanRight(scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - EDGE_SLACK_PX);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    // Nội dung đổi bề rộng (thêm tab, đổi chữ) mà khung không đổi.
    for (const child of scroller.children) observer.observe(child);
    scroller.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      scroller.removeEventListener('scroll', update);
    };
  }, [scroller]);

  return { scroller, setScroller, canLeft, canRight };
}

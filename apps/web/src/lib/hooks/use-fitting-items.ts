'use client';

import { useCallback, useEffect, useState } from 'react';

/** Bề rộng dự trù cho mục chưa từng hiện nên chưa đo được. */
const UNKNOWN_WIDTH = 120;

const marked = (row: HTMLElement) =>
  row.querySelectorAll<HTMLElement>('[data-fit], [data-fit-more], [data-fit-fixed]');

/** Bề rộng dùng được và khoảng cách giữa các mục, đọc từ CSS của hàng. */
function spaceOf(row: HTMLElement) {
  const css = getComputedStyle(row);
  const px = (value: string) => Number.parseFloat(value) || 0;
  return { width: row.clientWidth - px(css.paddingLeft) - px(css.paddingRight), gap: px(css.columnGap) };
}

export interface FittingItem {
  key: string;
  /** Không được ẩn (vd bộ lọc đang bật). */
  pinned: boolean;
}

/**
 * Tìm các mục phải cất đi để một hàng ngang không bị xuống dòng. Trong hàng gắn `ref={setRow}`, đánh dấu:
 * `data-fit="<key>"` = mục cất được, `data-fit-more` = nút "xem thêm" (`always` = luôn có), `data-fit-fixed` = luôn chiếm chỗ.
 * Mục cất trước là mục đứng cuối. `layoutKey` đổi khi có phần tử `data-fit-fixed` hiện thêm hoặc mất đi.
 */
export function useFittingItems(items: FittingItem[], layoutKey: string) {
  const [row, setRow] = useState<HTMLElement | null>(null);
  const [hidden, setHidden] = useState<readonly string[]>([]);
  const [widths] = useState(() => new Map<string, number>());
  const signature = JSON.stringify([items, layoutKey]);

  const measure = useCallback(() => {
    if (!row) return;
    const [list] = JSON.parse(signature) as [FittingItem[], string];
    const { width, gap } = spaceOf(row);
    let fixed = 0;
    let more = UNKNOWN_WIDTH;
    let hasMore = false;
    for (const el of marked(row)) {
      if (el.offsetWidth === 0) continue;
      if (el.dataset.fit !== undefined) widths.set(el.dataset.fit, el.offsetWidth);
      else if (el.dataset.fitMore !== undefined) {
        more = el.offsetWidth;
        hasMore = el.dataset.fitMore === 'always';
      } else fixed += el.offsetWidth + gap;
    }
    const widthOf = (key: string) => (widths.get(key) ?? UNKNOWN_WIDTH) + gap;
    const available = width + gap;
    const keep = [...list];
    const used = () => fixed + keep.reduce((sum, i) => sum + widthOf(i.key), 0);
    const dropped: string[] = [];
    while (used() + (hasMore || dropped.length > 0 ? more + gap : 0) > available) {
      const at = keep.findLastIndex((i) => !i.pinned);
      if (at < 0) break;
      dropped.push(...keep.splice(at, 1).map((i) => i.key));
    }
    setHidden((prev) => (prev.join('|') === dropped.join('|') ? prev : dropped));
  }, [row, signature, widths]);

  useEffect(() => {
    if (!row) return;
    // Báo ngay lần đầu và mỗi khi hàng hoặc một mục đổi bề rộng; chạy trước khi vẽ nên không nháy.
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    for (const el of marked(row)) observer.observe(el);
    return () => observer.disconnect();
  }, [row, measure]);

  return { setRow, hidden };
}

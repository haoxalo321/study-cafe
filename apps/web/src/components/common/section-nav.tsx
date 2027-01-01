'use client';

import { useEffect, useState } from 'react';
import { EdgeFades } from '@/components/common/edge-fades';
import { useScrollEdges } from '@/lib/hooks/use-scroll-edges';
import { cn } from '@/lib/utils';
import { PAGE_TAB_ITEM_ACTIVE_CLASS, PAGE_TAB_ITEM_CLASS, PAGE_TAB_ITEM_IDLE_CLASS } from './page-tabs';

/** Mép trên vùng đọc (dưới thanh đầu trang + mục lục dính): mục có đầu đã cuộn qua mép này là mục đang xem. */
const READING_LINE_PX = 140;
/** Coi như đã cuộn tới cuối trang (sai số làm tròn của trình duyệt). */
const BOTTOM_SLACK_PX = 2;
/** Bấm 1 mục → giữ mục đó trong lúc trình duyệt cuộn mượt tới nơi (không nhảy qua các mục đi ngang). */
const CLICK_HOLD_MS = 1000;
const ID_SEPARATOR = ' ';

/**
 * Mục đang xem: mục cuối cùng có đầu đã qua vạch đọc. Đã cuộn tới cuối trang thì các mục cuối không thể lên tới vạch
 * → chọn mục cuối cùng đang hiện trên màn hình (vd bấm "Hồ sơ" — mục cuối — phải tô "Hồ sơ", không phải mục trước).
 */
function currentSection(elements: HTMLElement[]): string | undefined {
  const atBottom =
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - BOTTOM_SLACK_PX;
  const tops = elements.map((el) => ({ id: el.id, top: el.getBoundingClientRect().top }));
  if (atBottom) return tops.filter((t) => t.top < window.innerHeight).at(-1)?.id ?? tops[0]?.id;
  return tops.filter((t) => t.top <= READING_LINE_PX).at(-1)?.id ?? tops[0]?.id;
}

/**
 * Mục lục dính trong trang dài (khuyến nghị của Baymard: trang dài + mục lục dính thay cho tab).
 * Chỉ hiện mục có phần tử `#id` trên trang; bấm = link `#id` (trình duyệt tự cuộn, URL giữ mục); tô mục đang xem.
 */
export function SectionNav({ items, label }: { items: { id: string; label: string }[]; label: string }) {
  const [present, setPresent] = useState<string[]>([]);
  const [active, setActive] = useState<string>();
  const [heldUntil, setHeldUntil] = useState(0);
  const { scroller, setScroller, canLeft, canRight } = useScrollEdges<HTMLElement>();
  const key = items.map((i) => i.id).join(ID_SEPARATOR);

  useEffect(() => {
    // Mục rỗng (khối tự ẩn theo quyền) không có phần tử con → không đưa vào mục lục.
    const elements = key
      .split(ID_SEPARATOR)
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null && el.childElementCount > 0);
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setPresent(elements.map((el) => el.id));
        if (Date.now() >= heldUntil) setActive(currentSection(elements));
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [key, heldUntil]);

  const shown = items.filter((i) => present.includes(i.id));
  if (shown.length < 2) return null;
  return (
    // Mục lục cuộn — cùng kiểu gạch chân với tab trang (`PageTabsList`) để mọi trang chi tiết một kiểu
    // (user góp ý 2026-12-10). Tên mục lục cho trình đọc màn hình nằm ở `aria-label`.
    // Khung dính bọc vùng cuộn: lớp mờ ở mép đứng yên khi cuộn ngang (thanh cuộn ẩn).
    <div className="bg-canvas/90 sticky top-16 z-10 -mx-1 mb-6 backdrop-blur print:hidden">
      <EdgeFades scroller={scroller} canLeft={canLeft} canRight={canRight} />
      <nav ref={setScroller} aria-label={label} className="overflow-x-auto px-1 [scrollbar-width:none]">
        <ul className="flex gap-1">
          {shown.map((i) => (
            <li key={i.id}>
              <a
                href={`#${i.id}`}
                onClick={() => {
                  setActive(i.id);
                  setHeldUntil(Date.now() + CLICK_HOLD_MS);
                }}
                aria-current={active === i.id ? 'location' : undefined}
                className={cn(
                  PAGE_TAB_ITEM_CLASS,
                  active === i.id ? PAGE_TAB_ITEM_ACTIVE_CLASS : PAGE_TAB_ITEM_IDLE_CLASS,
                )}
              >
                {i.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

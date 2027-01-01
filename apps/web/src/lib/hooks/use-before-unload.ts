'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { askDiscard } from '@/lib/ask-discard';
import { guardHistory } from '@/lib/history-guard';

/** Liên kết chuyển trang trong ứng dụng vừa được nhấn bằng chuột thường (không Ctrl/⌘/Shift/chuột giữa). */
function inAppAnchor(event: MouseEvent): HTMLAnchorElement | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const anchor = (event.target as Element | null)?.closest?.('a[href]');
  if (
    !(anchor instanceof HTMLAnchorElement) ||
    anchor.target === '_blank' ||
    anchor.hasAttribute('download')
  ) {
    return null;
  }
  const url = new URL(anchor.href, window.location.href);
  const isOtherPage =
    url.origin === window.location.origin &&
    (url.pathname !== window.location.pathname || url.search !== window.location.search);
  return isOtherPage ? anchor : null;
}

/** Vị trí trong lịch sử của trình duyệt; trình duyệt cũ không có thì null. */
const historyIndex = (): number | null =>
  (window as { navigation?: { currentEntry: { index: number } | null } }).navigation?.currentEntry?.index ??
  null;

/**
 * Hỏi lại trước khi mất thay đổi chưa lưu: nhấn liên kết chuyển trang trong ứng dụng (Next không có sự kiện chặn điều
 * hướng), lùi / tiến bằng nút của trình duyệt hay nút "Quay lại" trên trang. Đóng thẻ, tải lại thì trình duyệt tự hỏi
 * bằng hộp của nó, trang web không thay được hộp này.
 */
export function useBeforeUnload(active: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const { pathname, search } = window.location;
    const index = historyIndex();
    let leaving = false;
    /** Hộp thoại trả lời sau nên luôn chặn trước, đồng ý rồi mới đi. */
    const askThen = async (leave: () => void) => {
      if (!(await askDiscard())) return;
      leaving = true;
      leave();
    };
    const warn = (event: BeforeUnloadEvent) => {
      if (!leaving) event.preventDefault();
    };
    const guardLink = (event: MouseEvent) => {
      if (leaving) return;
      const anchor = inAppAnchor(event);
      if (!anchor) return;
      event.preventDefault();
      event.stopPropagation();
      // Nhấn lại đúng liên kết đó để giữ mọi việc kèm theo nó, trừ khi nó đã đóng cùng ngăn kéo của menu.
      void askThen(() => (anchor.isConnected ? anchor.click() : router.push(anchor.href)));
    };
    const releaseHistory = guardHistory((event) => {
      if (leaving) return;
      // Next chưa kịp biết là đã đổi trang: trả lịch sử về chỗ cũ, trang và chữ đang nhập còn nguyên.
      event.stopImmediatePropagation();
      // Đã về lại trang này, hoặc chỉ đổi phần `#`.
      if (window.location.pathname === pathname && window.location.search === search) return;
      const now = historyIndex();
      const steps = index !== null && now !== null ? now - index : -1;
      window.history.go(-steps);
      void askThen(() => window.history.go(steps));
    });
    window.addEventListener('beforeunload', warn);
    // Pha capture: chạy trước onClick của <Link> (React gắn ở root) và trước bộ điều hướng của Next.
    document.addEventListener('click', guardLink, true);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', guardLink, true);
      releaseHistory();
    };
  }, [active, router]);
}

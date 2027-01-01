'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { guardHistory } from '@/lib/history-guard';

/** Click chuột thường (không Ctrl/⌘/Shift/chuột giữa) vào link chuyển trang trong app. */
function inAppNavigation(event: MouseEvent): boolean {
  if (event.defaultPrevented || event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  const anchor = (event.target as Element | null)?.closest?.('a[href]');
  if (
    !(anchor instanceof HTMLAnchorElement) ||
    anchor.target === '_blank' ||
    anchor.hasAttribute('download')
  ) {
    return false;
  }
  const url = new URL(anchor.href, window.location.href);
  return (
    url.origin === window.location.origin &&
    (url.pathname !== window.location.pathname || url.search !== window.location.search)
  );
}

/** Vị trí trong lịch sử của trình duyệt; trình duyệt cũ không có thì null. */
const historyIndex = (): number | null =>
  (window as { navigation?: { currentEntry: { index: number } | null } }).navigation?.currentEntry?.index ??
  null;

/**
 * Hỏi lại trước khi mất thay đổi chưa lưu: đóng tab / tải lại (hộp của trình duyệt, không tùy biến chữ), bấm link
 * chuyển trang trong app — menu, đường dẫn, lối tắt (Next không có sự kiện chặn điều hướng), và lùi / tiến
 * bằng nút của trình duyệt hay nút "Quay lại" trên trang.
 */
export function useBeforeUnload(active: boolean) {
  const t = useTranslations('common');
  const question = t('leaveUnsaved');
  useEffect(() => {
    if (!active) return;
    const { pathname, search } = window.location;
    const index = historyIndex();
    let leaving = false;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    const guardLink = (event: MouseEvent) => {
      if (!inAppNavigation(event)) return;
      if (window.confirm(question)) {
        leaving = true;
        return;
      }
      event.preventDefault();
      event.stopPropagation();
    };
    const releaseHistory = guardHistory((event) => {
      if (leaving) return;
      // Đã về lại trang này sau khi người dùng chọn ở lại, hoặc chỉ đổi phần `#`.
      const stayed = window.location.pathname === pathname && window.location.search === search;
      if (!stayed && window.confirm(question)) {
        leaving = true;
        return;
      }
      // Next chưa kịp biết là đã đổi trang: trả lịch sử về chỗ cũ, trang và chữ đang nhập còn nguyên.
      event.stopImmediatePropagation();
      if (stayed) return;
      const now = historyIndex();
      window.history.go(index !== null && now !== null ? index - now : 1);
    });
    window.addEventListener('beforeunload', warn);
    // Pha capture: chạy trước onClick của <Link> (React gắn ở root) và trước bộ điều hướng của Next.
    document.addEventListener('click', guardLink, true);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', guardLink, true);
      releaseHistory();
    };
  }, [active, question]);
}

'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { APP_NAME } from '@/components/layout/brand';

/** Tên thẻ trình duyệt theo tiêu đề trang đang mở, để phân biệt khi mở nhiều thẻ. */
export function PageTitle({ title }: { title: string }) {
  const pathname = usePathname();
  useEffect(() => {
    const full = `${title} - ${APP_NAME}`;
    document.title = full;
    // Next ghi tên chung của ứng dụng vào thẻ `<title>` sau khi trang mới đã hiện ra: đặt lại tên của trang.
    const observer = new MutationObserver(() => {
      if (document.title !== full) document.title = full;
    });
    observer.observe(document.head, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [title, pathname]);
  return null;
}

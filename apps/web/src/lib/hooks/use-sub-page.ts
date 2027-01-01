import { useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { SUB_PAGE, type SubPage } from '@/config/routes';
import { queryUrl } from '@/lib/query-url';

const NONE = { [SUB_PAGE.EDIT]: undefined, [SUB_PAGE.MOVE]: undefined };

/**
 * Màn hình con chiếm cả trang (thêm, sửa) nằm trên địa chỉ trang: nút lùi của trình duyệt và "Quay lại" đưa về danh
 * sách, tải lại vẫn đúng màn hình. `target`: đang làm với gì, vd id bản ghi.
 */
export function useSubPage() {
  const params = useSearchParams();
  const page = Object.values(SUB_PAGE).find((key) => params.has(key));
  const open = useCallback((key: SubPage, target: string) => {
    window.history.pushState(null, '', queryUrl({ ...NONE, [key]: target }));
    window.scrollTo({ top: 0 });
  }, []);
  const close = useCallback(() => window.history.replaceState(null, '', queryUrl(NONE)), []);
  return { page, target: page && params.get(page), open, close };
}

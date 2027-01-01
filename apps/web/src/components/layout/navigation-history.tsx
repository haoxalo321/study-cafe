'use client';

import { usePathname } from 'next/navigation';
import { createContext, type ReactNode, use, useEffect, useRef, useState } from 'react';

const CanGoBackContext = createContext(false);

/**
 * Ghi nhận đã có điều hướng bên trong ứng dụng chưa — nút "Quay lại" dùng lịch sử trình duyệt (giữ bộ lọc trên URL)
 * khi trang trước là trang của ứng dụng; mở thẳng bằng link thì về trang cha thay vì rời ứng dụng.
 */
export function NavigationHistoryProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const first = useRef(pathname);
  const [canGoBack, setCanGoBack] = useState(false);
  useEffect(() => {
    // Đổi trang lần đầu → từ đây trở đi trang trước chắc chắn thuộc ứng dụng.
    if (pathname !== first.current) setCanGoBack(true);
  }, [pathname]);
  return <CanGoBackContext value={canGoBack}>{children}</CanGoBackContext>;
}

export function useCanGoBack(): boolean {
  return use(CanGoBackContext);
}

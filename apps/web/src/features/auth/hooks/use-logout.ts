'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ROUTES } from '@/config/routes';
import { useCurrentUser } from '@/lib/auth/current-user-context';
import { clearRecentRecords } from '@/lib/recent-records';
import { authApi } from '../api/auth.api';

/**
 * Đăng xuất rồi về trang đăng nhập; xóa "xem gần đây" và toàn bộ dữ liệu đã tải (cache React Query) của người này khỏi
 * máy — máy có thể dùng chung, người đăng nhập sau không được thấy dữ liệu cũ.
 */
export function useLogout() {
  const queryClient = useQueryClient();
  const { id: userId } = useCurrentUser();
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    clearRecentRecords(userId);
    try {
      await authApi.logout();
    } finally {
      queryClient.clear();
      // Đăng xuất phía server lỗi thì cookie vẫn bị API xóa khi hết hạn; luôn đưa người dùng về trang đăng nhập.
      // Tải trang mới, không chuyển trang trong ứng dụng: Next giữ các trang vừa xem ở dạng ẩn, còn dữ liệu của người này.
      window.location.replace(ROUTES.LOGIN);
    }
  }

  return { logout, pending };
}

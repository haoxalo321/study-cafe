import { API_ROUTES, apiUrl, type CurrentUser } from '@cafe/shared';
import { cache } from 'react';
import { ApiRequestError } from '@/lib/api/api-error';
import { serverFetch } from '@/lib/api/server-fetch';

/**
 * Người dùng hiện tại (phía server). `cache` → gọi nhiều lần trong 1 request chỉ tốn 1 lần gọi API.
 * Trả null khi chưa đăng nhập / phiên hết hạn. Lỗi khác ném tiếp để error boundary xử lý.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  try {
    return await serverFetch<CurrentUser>(apiUrl(API_ROUTES.AUTH_ME));
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) return null;
    throw error;
  }
});

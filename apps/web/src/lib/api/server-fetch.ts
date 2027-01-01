import { cookies } from 'next/headers';
import { API_URL } from '@/config/env';
import { readEnvelope } from './api-error';

/**
 * Gọi API từ Server Component, CHỈ dùng phía server. Chuyển tiếp cookie phiên của request hiện tại.
 * Đọc cookies() nên nơi gọi phải nằm trong <Suspense> (cacheComponents).
 */
export async function serverFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const cookie = (await cookies()).toString();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    cache: 'no-store',
    headers: { ...init.headers, cookie },
  });
  return readEnvelope<T>(res);
}

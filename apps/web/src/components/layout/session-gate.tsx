import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { ROUTES } from '@/config/routes';
import { getCurrentUser } from '@/lib/auth/current-user';
import { AppShell } from './app-shell';

/**
 * Chỉ người đang đăng nhập mới vào được khung ứng dụng. Quyền thật vẫn do API kiểm ở mọi endpoint.
 * Đọc phiên → phải đặt trong <Suspense> (cacheComponents).
 */
export async function SessionGate({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect(ROUTES.LOGIN);
  return <AppShell user={user}>{children}</AppShell>;
}

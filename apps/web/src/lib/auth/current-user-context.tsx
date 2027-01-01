'use client';

import { type CurrentUser, type Permission } from '@cafe/shared';
import { createContext, type ReactNode, use } from 'react';

const CurrentUserContext = createContext<CurrentUser | null>(null);

/** Đặt bởi AppShell sau khi SessionGate xác thực. */
export function CurrentUserProvider({ user, children }: { user: CurrentUser; children: ReactNode }) {
  return <CurrentUserContext value={user}>{children}</CurrentUserContext>;
}

export function useCurrentUser(): CurrentUser {
  const user = use(CurrentUserContext);
  if (!user) throw new Error('useCurrentUser phải nằm trong CurrentUserProvider');
  return user;
}

/** Người dùng hiện tại có quyền này. Chỉ để ẩn, hiện nút và mục: quyền thật kiểm ở API. */
export function usePermission(permission: Permission): boolean {
  return useCurrentUser().permissions.includes(permission);
}

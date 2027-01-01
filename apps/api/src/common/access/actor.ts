import type { Role } from '@cafe/shared';

/** Người đang thao tác. Quyền suy ra từ vai trò (`ROLE_PERMISSIONS`). */
export interface Actor {
  id: string;
  role: Role;
}

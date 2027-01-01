/** Vai trò cố định trong code (ADR-007). Quyền của từng vai trò: `constants/role-permissions.ts`. */
export const Role = {
  /** Chủ quán. */
  OWNER: 'OWNER',
  /** Nhân viên. */
  STAFF: 'STAFF',
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export const ROLES = Object.values(Role);

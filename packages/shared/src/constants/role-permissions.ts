import { Permission, PERMISSIONS } from '../enums/permission.enum.js';
import { Role } from '../enums/role.enum.js';

/** Danh sách quyền của mỗi vai trò (spec 01 §2, spec 03 §3). Thêm quyền mới thì sửa ở đây, api và web cùng đổi theo. */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  [Role.OWNER]: PERMISSIONS,
  [Role.STAFF]: [Permission.PRICE_VIEW],
};

export const hasPermission = (role: Role, permission: Permission): boolean =>
  ROLE_PERMISSIONS[role].includes(permission);

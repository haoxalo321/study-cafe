import { type CurrentUser, ROLE_PERMISSIONS } from '@cafe/shared';
import type { Account } from '../../accounts/index.js';

export const toCurrentUser = ({ id, email, fullName, role, locale }: Account): CurrentUser => ({
  id,
  email,
  fullName,
  role,
  locale,
  permissions: [...ROLE_PERMISSIONS[role]],
});

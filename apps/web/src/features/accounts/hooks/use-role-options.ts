'use client';

import { ROLES } from '@cafe/shared';
import { useTranslations } from 'next-intl';

/** Lựa chọn vai trò cho ô lọc và form. */
export function useRoleOptions() {
  const label = useTranslations('label');
  return ROLES.map((role) => ({ value: role, label: label(`role.${role}`) }));
}

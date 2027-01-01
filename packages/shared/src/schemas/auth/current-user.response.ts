import { z } from 'zod';
import { LOCALES } from '../../constants/locale.js';
import { PERMISSIONS } from '../../enums/permission.enum.js';
import { ROLES } from '../../enums/role.enum.js';
import '../common/zod-locale.js';

export const currentUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  fullName: z.string(),
  role: z.enum(ROLES),
  /** Web dùng để ẩn, hiện mục và nút. Quyền thật kiểm ở API. */
  permissions: z.array(z.enum(PERMISSIONS)),
  /** null = chưa chọn ngôn ngữ lần nào. */
  locale: z.enum(LOCALES).nullable().default(null),
});

export type CurrentUser = z.infer<typeof currentUserSchema>;

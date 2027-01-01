import { z } from 'zod';
import { LOCALES } from '../../constants/locale.js';
import '../common/zod-locale.js';

/** Ngôn ngữ của tài khoản mình. */
export const updateLocaleSchema = z.object({ locale: z.enum(LOCALES) });
export type UpdateLocaleInput = z.infer<typeof updateLocaleSchema>;

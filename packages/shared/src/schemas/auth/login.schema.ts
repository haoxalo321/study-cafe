import { z } from 'zod';
import { PASSWORD_MAX } from '../../constants/account.js';
import { validationText } from '../../i18n/message-ref.js';
import { emailSchema } from '../common/primitives.js';

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, { error: validationText('password') })
    .max(PASSWORD_MAX),
});

export type LoginInput = z.infer<typeof loginSchema>;

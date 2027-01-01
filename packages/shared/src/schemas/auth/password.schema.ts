import { z } from 'zod';
import { PASSWORD_MAX, PASSWORD_MIN } from '../../constants/account.js';
import { validationText } from '../../i18n/message-ref.js';
import { emailSchema } from '../common/primitives.js';

/** Mật khẩu đặt mới (spec 01 BR-7). */
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, { error: validationText('passwordMin', { min: PASSWORD_MIN }) })
  .max(PASSWORD_MAX, { error: validationText('passwordMax', { max: PASSWORD_MAX }) });

export const forgotPasswordSchema = z.object({ email: emailSchema });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

/** Mã trong liên kết đặt mật khẩu. */
export const setPasswordLinkSchema = z.object({ token: z.string().min(1).max(128) });
export type SetPasswordLinkInput = z.infer<typeof setPasswordLinkSchema>;

export const setPasswordSchema = setPasswordLinkSchema.extend({ newPassword: passwordSchema });
export type SetPasswordInput = z.infer<typeof setPasswordSchema>;

/** Form trên web: nhập mật khẩu hai lần. */
export const setPasswordFormSchema = z
  .object({ newPassword: passwordSchema, confirmPassword: z.string() })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: validationText('passwordMismatch'),
  });
export type SetPasswordFormValues = z.infer<typeof setPasswordFormSchema>;

/** Chủ của liên kết: trang đặt mật khẩu hiển thị để người nhận biết đang đặt cho tài khoản nào. */
export interface SetPasswordTarget {
  email: string;
  fullName: string;
}

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, { error: validationText('passwordCurrent') })
      .max(PASSWORD_MAX),
    newPassword: passwordSchema,
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    path: ['newPassword'],
    message: validationText('passwordSame'),
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

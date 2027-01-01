import { INVITATION_LINK_HOURS, RESET_LINK_MINUTES } from '@cafe/shared';

export const PasswordTokenPurpose = { INVITATION: 'INVITATION', RESET: 'RESET' } as const;
export type PasswordTokenPurpose = (typeof PasswordTokenPurpose)[keyof typeof PasswordTokenPurpose];

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

const TTL_MS: Record<PasswordTokenPurpose, number> = {
  [PasswordTokenPurpose.INVITATION]: INVITATION_LINK_HOURS * HOUR_MS,
  [PasswordTokenPurpose.RESET]: RESET_LINK_MINUTES * MINUTE_MS,
};

export const tokenExpiry = (purpose: PasswordTokenPurpose, now: Date): Date =>
  new Date(now.getTime() + TTL_MS[purpose]);

/** Tối đa chừng này thư lấy lại mật khẩu mỗi giờ cho một tài khoản (spec 01 BR-5). */
export const MAX_RESETS_PER_HOUR = 3;
export const hourBefore = (now: Date): Date => new Date(now.getTime() - HOUR_MS);

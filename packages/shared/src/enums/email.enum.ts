/** Các loại email hệ thống gửi (spec 01). */
export const EmailKind = {
  INVITATION: 'INVITATION',
  PASSWORD_RESET: 'PASSWORD_RESET',
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
} as const;
export type EmailKind = (typeof EmailKind)[keyof typeof EmailKind];
export const EMAIL_KINDS = Object.values(EmailKind);

/** `SENT`: máy chủ gửi thư đã nhận để chuyển đi, không chắc người nhận đã thấy. */
export const EmailStatus = { SENT: 'SENT', FAILED: 'FAILED' } as const;
export type EmailStatus = (typeof EmailStatus)[keyof typeof EmailStatus];
export const EMAIL_STATUSES = Object.values(EmailStatus);

export const EmailKind = {
  INVITATION: 'INVITATION',
  PASSWORD_RESET: 'PASSWORD_RESET',
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
} as const;
export type EmailKind = (typeof EmailKind)[keyof typeof EmailKind];

export const EmailStatus = { SENT: 'SENT', FAILED: 'FAILED' } as const;
export type EmailStatus = (typeof EmailStatus)[keyof typeof EmailStatus];

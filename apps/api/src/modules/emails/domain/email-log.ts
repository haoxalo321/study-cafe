import { AccountStatus, EmailKind } from '@cafe/shared';

/** Tài khoản đang ở trạng thái này thì gửi lại được loại email này (spec 05 BR-4 đến BR-6). */
export function canResend(kind: EmailKind, accountStatus: AccountStatus): boolean {
  switch (kind) {
    case EmailKind.INVITATION:
      return accountStatus === AccountStatus.INVITED;
    case EmailKind.PASSWORD_RESET:
      return accountStatus !== AccountStatus.LOCKED;
    case EmailKind.PASSWORD_CHANGED:
      return false;
  }
}

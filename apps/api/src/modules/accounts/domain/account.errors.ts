import { ErrorCode } from '@cafe/shared';
import { ConflictError, NotFoundError, RateLimitedError } from '../../../common/errors/domain-error.js';
import { msg } from '../../../common/i18n/msg.js';

export class AccountNotFoundError extends NotFoundError {
  constructor() {
    super(ErrorCode.NOT_FOUND, msg('accounts.error.notFound'));
  }
}

export class EmailTakenError extends ConflictError {
  constructor() {
    const message = msg('accounts.error.emailTaken');
    super(ErrorCode.ACCOUNT_EMAIL_TAKEN, message, [{ field: 'email', message }]);
  }
}

export class SelfLockError extends ConflictError {
  constructor() {
    super(ErrorCode.ACCOUNT_SELF_CHANGE, msg('accounts.error.selfLock'));
  }
}

export class SelfRoleChangeError extends ConflictError {
  constructor() {
    super(ErrorCode.ACCOUNT_SELF_CHANGE, msg('accounts.error.selfRole'));
  }
}

export class LastOwnerError extends ConflictError {
  constructor() {
    super(ErrorCode.ACCOUNT_LAST_OWNER, msg('accounts.error.lastOwner'));
  }
}

export class AccountNotInvitedError extends ConflictError {
  constructor() {
    super(ErrorCode.ACCOUNT_NOT_INVITED, msg('accounts.error.notInvited'));
  }
}

export class AccountLockedError extends ConflictError {
  constructor() {
    super(ErrorCode.ACCOUNT_LOCKED, msg('accounts.error.locked'));
  }
}

/** Đã đủ số email lấy lại mật khẩu trong một giờ (spec 01 BR-5). */
export class ResetLimitError extends RateLimitedError {
  constructor() {
    super(ErrorCode.TOO_MANY_REQUESTS, msg('accounts.error.resetLimit'));
  }
}

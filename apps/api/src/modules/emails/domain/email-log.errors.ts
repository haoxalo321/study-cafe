import { ErrorCode } from '@cafe/shared';
import { ConflictError, NotFoundError } from '../../../common/errors/domain-error.js';
import { msg } from '../../../common/i18n/msg.js';

export class EmailLogNotFoundError extends NotFoundError {
  constructor() {
    super(ErrorCode.NOT_FOUND, msg('emails.error.notFound'));
  }
}

export class EmailNotResendableError extends ConflictError {
  constructor() {
    super(ErrorCode.EMAIL_NOT_RESENDABLE, msg('emails.error.notResendable'));
  }
}

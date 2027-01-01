import { ErrorCode } from '@cafe/shared';
import {
  ConflictError,
  RateLimitedError,
  UnauthenticatedError,
  ValidationError,
} from '../../../common/errors/domain-error.js';
import { msg } from '../../../common/i18n/msg.js';

/** Sai email, sai mật khẩu hoặc tài khoản không đăng nhập được: cùng một câu để không lộ email nào có tài khoản (spec 01 BR-10). */
export class InvalidCredentialsError extends UnauthenticatedError {
  constructor() {
    super(ErrorCode.AUTH_INVALID_CREDENTIALS, msg('auth.error.invalidCredentials'));
  }
}

export class TooManyLoginAttemptsError extends RateLimitedError {
  constructor(minutes: number) {
    super(ErrorCode.TOO_MANY_REQUESTS, msg('auth.error.tooManyAttempts', { minutes }));
  }
}

export class WrongPasswordError extends ValidationError {
  constructor() {
    const message = msg('auth.error.wrongPassword');
    super(ErrorCode.AUTH_WRONG_PASSWORD, message, [{ field: 'currentPassword', message }]);
  }
}

/** Liên kết sai, đã dùng, hết hạn hoặc tài khoản đã khóa: cùng một câu. */
export class PasswordLinkInvalidError extends ConflictError {
  constructor() {
    super(ErrorCode.SET_PASSWORD_LINK_INVALID, msg('auth.error.linkInvalid'));
  }
}

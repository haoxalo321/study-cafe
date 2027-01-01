import { ErrorCode } from '@cafe/shared';
import { ConflictError, NotFoundError } from '../../../common/errors/domain-error.js';
import { msg } from '../../../common/i18n/msg.js';

export class PriceNotFoundError extends NotFoundError {
  constructor() {
    super(ErrorCode.NOT_FOUND, msg('price-list.error.notFound'));
  }
}

export class PriceNameTakenError extends ConflictError {
  constructor() {
    const message = msg('price-list.error.nameTaken');
    super(ErrorCode.PRICE_NAME_TAKEN, message, [{ field: 'name', message }]);
  }
}

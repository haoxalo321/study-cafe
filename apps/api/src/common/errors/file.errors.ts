import { ErrorCode } from '@cafe/shared';
import { msg } from '../i18n/msg.js';
import { NotFoundError } from './domain-error.js';

/** Khóa còn trong database nhưng tệp không còn trong kho. */
export class StoredFileNotFoundError extends NotFoundError {
  constructor() {
    super(ErrorCode.FILE_NOT_FOUND, msg('common.file.notFound'));
  }
}

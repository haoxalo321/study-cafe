import { StandardSchemaValidationPipe } from '@nestjs/common';
import { ErrorCode } from '@cafe/shared';
import { msg } from '../../common/i18n/msg.js';
import { ValidationError } from '../../common/errors/domain-error.js';

type IssuePath = ReadonlyArray<PropertyKey | { readonly key: PropertyKey }> | undefined;

function toField(path: IssuePath): string {
  return (path ?? []).map((p) => String(typeof p === 'object' ? p.key : p)).join('.');
}

/** Validate theo schema zod khai báo ở `@Body({ schema })`, `@Query({ schema })`, `@Param(..., { schema })`. */
export function createValidationPipe(): StandardSchemaValidationPipe {
  return new StandardSchemaValidationPipe({
    exceptionFactory: (issues) =>
      new ValidationError(
        ErrorCode.VALIDATION_FAILED,
        msg('common.http.invalid'),
        issues.map((i) => ({ field: toField(i.path), message: i.message })),
      ),
  });
}

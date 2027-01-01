import type { ApiErrorDetail, ErrorCode } from '@cafe/shared';

/**
 * Loại lỗi nghiệp vụ. Domain/application chỉ biết `kind`, không biết HTTP —
 * AllExceptionsFilter (core/http) map `kind` → HTTP status.
 */
export const DomainErrorKind = {
  VALIDATION: 'VALIDATION',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  /** Vượt giới hạn tần suất (429). */
  RATE_LIMITED: 'RATE_LIMITED',
  /** Dịch vụ ngoài lỗi / trả sai (502). */
  UPSTREAM_FAILED: 'UPSTREAM_FAILED',
  /** Chưa phục vụ được (503). */
  UNAVAILABLE: 'UNAVAILABLE',
} as const;
export type DomainErrorKind = (typeof DomainErrorKind)[keyof typeof DomainErrorKind];

export abstract class DomainError extends Error {
  abstract readonly kind: DomainErrorKind;

  /** Dữ liệu bổ sung trả kèm lỗi (vd id bản ghi đã có khi trùng). */
  meta?: Record<string, string>;

  protected constructor(
    readonly code: ErrorCode,
    message: string,
    readonly details?: ApiErrorDetail[],
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends DomainError {
  readonly kind = DomainErrorKind.VALIDATION;
  constructor(code: ErrorCode, message: string, details?: ApiErrorDetail[]) {
    super(code, message, details);
  }
}

export class UnauthenticatedError extends DomainError {
  readonly kind = DomainErrorKind.UNAUTHENTICATED;
  constructor(code: ErrorCode, message: string) {
    super(code, message);
  }
}

export class ForbiddenError extends DomainError {
  readonly kind = DomainErrorKind.FORBIDDEN;
  constructor(code: ErrorCode, message: string) {
    super(code, message);
  }
}

export class NotFoundError extends DomainError {
  readonly kind = DomainErrorKind.NOT_FOUND;
  constructor(code: ErrorCode, message: string) {
    super(code, message);
  }
}

export class ConflictError extends DomainError {
  readonly kind = DomainErrorKind.CONFLICT;
  constructor(code: ErrorCode, message: string, details?: ApiErrorDetail[]) {
    super(code, message, details);
  }
}

export class RateLimitedError extends DomainError {
  readonly kind = DomainErrorKind.RATE_LIMITED;
  constructor(code: ErrorCode, message: string) {
    super(code, message);
  }
}

export class UpstreamFailedError extends DomainError {
  readonly kind = DomainErrorKind.UPSTREAM_FAILED;
  constructor(code: ErrorCode, message: string) {
    super(code, message);
  }
}

export class UnavailableError extends DomainError {
  readonly kind = DomainErrorKind.UNAVAILABLE;
  constructor(code: ErrorCode, message: string) {
    super(code, message);
  }
}

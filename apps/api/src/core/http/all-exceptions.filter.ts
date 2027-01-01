import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Inject,
  Logger,
} from '@nestjs/common';
import { type ApiError, ErrorCode, type Locale, REQUEST_ID_META } from '@cafe/shared';
import type { Request, Response } from 'express';
import { DomainError, DomainErrorKind } from '../../common/errors/domain-error.js';
import { ServiceBusyError } from '../../common/errors/service-busy.error.js';
import { msg } from '../../common/i18n/msg.js';
import { TRANSLATOR, type TranslatorPort } from '../../common/ports/translator.port.js';
import { isDatabaseBusy } from '../database/database-busy.js';
import { localeOf } from '../i18n/request-locale.js';
import type { RequestWithId } from '../logger/request-id.js';

const STATUS_BY_KIND: Record<DomainErrorKind, number> = {
  [DomainErrorKind.VALIDATION]: HttpStatus.BAD_REQUEST,
  [DomainErrorKind.UNAUTHENTICATED]: HttpStatus.UNAUTHORIZED,
  [DomainErrorKind.FORBIDDEN]: HttpStatus.FORBIDDEN,
  [DomainErrorKind.NOT_FOUND]: HttpStatus.NOT_FOUND,
  [DomainErrorKind.CONFLICT]: HttpStatus.CONFLICT,
  [DomainErrorKind.RATE_LIMITED]: HttpStatus.TOO_MANY_REQUESTS,
  [DomainErrorKind.UPSTREAM_FAILED]: HttpStatus.BAD_GATEWAY,
  [DomainErrorKind.UNAVAILABLE]: HttpStatus.SERVICE_UNAVAILABLE,
};

/** Lỗi HTTP do framework ném (route không tồn tại, rate limit, body hỏng...). */
const HTTP_FALLBACK: Record<number, { code: ErrorCode; message: string }> = {
  400: { code: ErrorCode.VALIDATION_FAILED, message: msg('common.http.invalid') },
  401: { code: ErrorCode.AUTH_UNAUTHENTICATED, message: msg('common.http.signIn') },
  403: { code: ErrorCode.AUTH_FORBIDDEN, message: msg('common.http.forbidden') },
  404: { code: ErrorCode.NOT_FOUND, message: msg('common.http.notFound') },
  413: { code: ErrorCode.VALIDATION_FAILED, message: msg('common.http.tooLarge') },
  429: { code: ErrorCode.TOO_MANY_REQUESTS, message: msg('common.http.tooFast') },
};

/** Mọi lỗi → envelope `{ error: { code, message, details? } }` (api-contract.md), câu theo ngôn ngữ người gọi. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(@Inject(TRANSLATOR) private readonly translator: TranslatorPort) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<RequestWithId & Request>();
    const res = http.getResponse<Response>();
    const { status, body } = this.toResponse(exception, req.requestId);
    req.errorCode = body.error.code;
    res.status(status).json(this.translate(body, localeOf(req)));
  }

  /** Lỗi chỉ mang mã câu; đây là nơi duy nhất biết người đọc dùng ngôn ngữ nào. */
  private translate({ error }: ApiError, locale: Locale): ApiError {
    const read = (message: string) => this.translator.text(message, locale);
    const details = error.details?.map((detail) => ({ ...detail, message: read(detail.message) }));
    return { error: { ...error, message: read(error.message), details } };
  }

  private toResponse(exception: unknown, requestId: string | undefined): { status: number; body: ApiError } {
    if (exception instanceof DomainError) {
      return {
        status: STATUS_BY_KIND[exception.kind],
        body: {
          error: {
            code: exception.code,
            message: exception.message,
            details: exception.details,
            meta: exception.meta,
          },
        },
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const fallback = HTTP_FALLBACK[status];
      if (fallback) return { status, body: { error: fallback } };
    }

    // Lỗi không lường trước: log đầy đủ ở server, không lộ chi tiết cho client — chỉ trả mã để tra log.
    if (exception instanceof Error) this.logger.error(exception.message, exception.stack);
    else this.logger.error(String(exception));
    const meta = requestId ? { [REQUEST_ID_META]: requestId } : undefined;
    // DB bận / hết giờ, quá nhiều việc nặng, hàng chờ băm mật khẩu quá dài: 503 = thử lại được, khác 500 = lỗi cần sửa.
    if (isDatabaseBusy(exception) || exception instanceof ServiceBusyError) {
      const message = msg('common.http.busy');
      return {
        status: HttpStatus.SERVICE_UNAVAILABLE,
        body: { error: { code: ErrorCode.SERVICE_BUSY, message, meta } },
      };
    }
    const message = msg('common.http.internal');
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: { error: { code: ErrorCode.INTERNAL_ERROR, message, meta } },
    };
  }
}

import { Logger } from '@nestjs/common';
import { API_ROUTES, type ErrorCode, REQUEST_ID_HEADER, type Role } from '@cafe/shared';
import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedRequest } from '../auth/decorators.js';
import { newRequestId, type RequestWithId } from './request-id.js';

/** Từ ngưỡng này ghi mức `warn` để lọc request chậm. */
export const SLOW_REQUEST_MS = 1_000;
const SERVER_ERROR = 500;
const CLIENT_ERROR = 400;
/** Không khớp route nào: không ghi đường dẫn thật (có thể chứa token, tên người). */
export const UNMATCHED_ROUTE = 'unmatched';
const HEALTH_ROUTES: ReadonlySet<string> = new Set([`/${API_ROUTES.HEALTH}`, `/${API_ROUTES.HEALTH_READY}`]);

export interface RequestLogEntry {
  requestId: string;
  method: string;
  /** Mẫu đường dẫn (`/api/v1/accounts/:id`), không phải đường dẫn thật. */
  route: string;
  status: number;
  durationMs: number;
  /** Lý do từ chối / lỗi — mã cố định trong code, không chứa dữ liệu người dùng. */
  errorCode?: ErrorCode;
  userId?: string;
  role?: Role;
  /** Trình duyệt ngắt trước khi nhận đủ response. */
  aborted?: true;
}

export const RequestLogLevel = { ERROR: 'error', WARN: 'warn', LOG: 'log' } as const;
export type RequestLogLevel = (typeof RequestLogLevel)[keyof typeof RequestLogLevel];

/** Mức log của 1 request; null = không ghi (health check thành công). */
export function requestLogLevel(entry: RequestLogEntry): RequestLogLevel | null {
  if (isHealthRoute(entry.route) && entry.status < CLIENT_ERROR) return null;
  if (entry.status >= SERVER_ERROR) return RequestLogLevel.ERROR;
  return entry.durationMs >= SLOW_REQUEST_MS ? RequestLogLevel.WARN : RequestLogLevel.LOG;
}

export const isHealthRoute = (route: string): boolean => HEALTH_ROUTES.has(route);

/** Mẫu đường dẫn, không phải đường dẫn thật — dùng cho cả log và số đo. */
export function routeOf(req: Request): string {
  const path: unknown = (req.route as { path?: unknown } | undefined)?.path;
  // Route bắt-tất-cả (middleware của Nest) cũng là "không khớp".
  return typeof path === 'string' && !path.includes('*') ? path : UNMATCHED_ROUTE;
}

const logger = new Logger('Request');

/**
 * Đứng ĐẦU chuỗi middleware (`configureApp`): cả request hỏng body, chưa đăng nhập, bị giới hạn tần suất đều có mã + 1
 * dòng log. Ghi ở `close` — có cả request bị ngắt giữa chừng. Không ghi query, body, header, IP.
 */
export function requestLog(
  req: RequestWithId & AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const requestId = newRequestId();
  const startedAt = performance.now();
  req.requestId = requestId;
  res.setHeader(REQUEST_ID_HEADER, requestId);

  res.once('close', () => {
    const entry: RequestLogEntry = {
      requestId,
      method: req.method,
      route: routeOf(req),
      status: res.statusCode,
      durationMs: Math.round(performance.now() - startedAt),
      ...(req.errorCode && { errorCode: req.errorCode }),
      ...(req.actor && { userId: req.actor.id, role: req.actor.role }),
      ...(!res.writableFinished && { aborted: true as const }),
    };
    const level = requestLogLevel(entry);
    if (!level) return;
    try {
      logger[level](`${entry.method} ${entry.route} ${entry.status} ${entry.durationMs}ms`, entry);
    } catch {
      // Lỗi trong listener sẽ làm sập tiến trình — thà mất 1 dòng log.
    }
  });
  next();
}

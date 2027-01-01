import type { ErrorCode } from '../../errors/error-codes.js';

/** Envelope chuẩn — xem .claude/rules/api-contract.md */
export interface ApiSuccess<T> {
  data: T;
}

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
}

export interface ApiPage<T> {
  data: T[];
  meta: PageMeta;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export interface ApiError {
  error: {
    code: ErrorCode;
    message: string;
    details?: ApiErrorDetail[];
    /** Dữ liệu bổ sung có cấu trúc (vd id bản ghi đã tồn tại khi trùng). */
    meta?: Record<string, string>;
  };
}

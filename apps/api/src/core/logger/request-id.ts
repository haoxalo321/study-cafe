import { randomBytes } from 'node:crypto';
import type { ErrorCode } from '@cafe/shared';
import type { Request } from 'express';

/** 48 bit ngẫu nhiên, 12 ký tự — đủ ngắn để người dùng đọc / gửi lại khi báo lỗi. */
const REQUEST_ID_BYTES = 6;

export interface RequestWithId extends Request {
  requestId?: string;
  /** `AllExceptionsFilter` gắn khi trả lỗi → dòng log request có lý do. */
  errorCode?: ErrorCode;
}

/** Luôn tự tạo, không nhận mã client gửi — tránh trùng mã, chèn nội dung lạ vào log. */
export const newRequestId = (): string => randomBytes(REQUEST_ID_BYTES).toString('hex');

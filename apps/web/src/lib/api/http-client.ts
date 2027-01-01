'use client';

import {
  PAGE_SIZE_MAX,
  ErrorCode,
  IDEMPOTENCY_KEY_HEADER,
  messageRef,
  RECORD_VERSION_HEADER,
} from '@cafe/shared';
import { loginUrl } from '@/config/routes';
import { ApiRequestError, type Page, readEnvelope, readPage } from './api-error';
import { withIdempotencyKey } from './idempotency';

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  /** Object → JSON; FormData → multipart. */
  body?: unknown;
  /** 401 thì trả lỗi cho nơi gọi thay vì về trang đăng nhập (dùng cho chính API đăng nhập). */
  handle401?: boolean;
  /** `version` của bản ghi đang mở — API từ chối nếu người khác đã sửa sau đó. */
  version?: string;
}

interface SendOptions extends RequestOptions {
  idempotencyKey?: string;
}

const JSON_HEADERS = { 'content-type': 'application/json' };

/** Gửi request; 401 = phiên hết hạn hoặc tài khoản bị khóa → về trang đăng nhập. */
async function send(url: string, options: SendOptions): Promise<Response> {
  const { body, handle401, headers, version, idempotencyKey, ...init } = options;
  const isForm = body instanceof FormData;
  const res = await fetch(url, {
    ...init,
    credentials: 'same-origin',
    headers: {
      ...(body === undefined || isForm ? {} : JSON_HEADERS),
      ...(version ? { [RECORD_VERSION_HEADER]: version } : {}),
      ...(idempotencyKey ? { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });

  return res.status === 401 && !handle401 ? sessionExpired() : res;
}

/** Cố ý tải lại toàn trang: xóa sạch state client của phiên cũ; module này không phải component nên không có router. */
function sessionExpired(): never {
  const { pathname, search } = window.location;
  window.location.assign(loginUrl(pathname + search));
  throw new ApiRequestError(401, ErrorCode.AUTH_UNAUTHENTICATED, messageRef('common.error.sessionExpired'));
}

/** Gọi API JSON từ trình duyệt. `url` lấy từ `apiUrl(API_ROUTES.X, params)` (rewrite cùng origin). */
export async function apiRequest<T>(url: string, options: RequestOptions = {}): Promise<T> {
  return readEnvelope<T>(await send(url, options));
}

/** Tạo dữ liệu qua endpoint có `@Idempotent()`: gửi lại sau khi mất mạng không tạo trùng. */
export function apiCreate<T>(url: string, body: object): Promise<T> {
  return withIdempotencyKey(`${url}\n${JSON.stringify(body)}`, async (idempotencyKey) =>
    readEnvelope<T>(await send(url, { method: 'POST', body, idempotencyKey })),
  );
}

/** Gọi API danh sách có phân trang → `{ items, meta }`. */
export async function apiRequestPage<T>(url: string, options: RequestOptions = {}): Promise<Page<T>> {
  return readPage<T>(await send(url, options));
}

/** Chặn trên khi tải đủ một danh sách: quá số trang này thì màn hình phải tìm / phân trang ở API. */
const ALL_PAGES_LIMIT = 20;

/**
 * Tải đủ một danh sách ngắn (ô chọn, bảng ứng viên của một tin): trang đầu cho biết tổng số, các trang sau tải song song.
 * Không dùng cho danh sách tăng mãi theo thời gian.
 */
export async function apiRequestAll<T>(path: string, query: object = {}): Promise<Page<T>> {
  const load = (page: number) =>
    apiRequestPage<T>(withQuery(path, { ...query, page, pageSize: PAGE_SIZE_MAX }));
  const first = await load(1);
  const pages = Math.min(Math.ceil(first.meta.total / PAGE_SIZE_MAX), ALL_PAGES_LIMIT);
  const rest = await Promise.all(Array.from({ length: Math.max(pages - 1, 0) }, (_, i) => load(i + 2)));
  return { items: [first, ...rest].flatMap((page) => page.items), meta: first.meta };
}

/** Query string từ object, bỏ giá trị rỗng. */
export function withQuery(url: string, params: object): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `${url}?${qs}` : url;
}

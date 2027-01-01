import {
  type ApiError,
  type ApiErrorDetail,
  type ApiPage,
  ErrorCode,
  messageRef,
  type PageMeta,
  REQUEST_ID_META,
} from '@cafe/shared';

/** Tệp này chạy ngoài component nên chỉ trả mã câu, nơi hiện dùng `useErrorText` hoặc `toastError`. */
export const NETWORK_ERROR = messageRef('common.error.network');

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: ApiErrorDetail[] = [],
    /** Dữ liệu bổ sung có cấu trúc từ API (vd `existingCompanyId` khi trùng mã số thuế). */
    readonly meta: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }

  /** Lỗi theo field → map vào form. */
  fieldErrors(): Record<string, string> {
    return Object.fromEntries(this.details.map((d) => [d.field, d.message]));
  }
}

function isApiError(body: unknown): body is ApiError {
  return typeof body === 'object' && body !== null && 'error' in body;
}

/** Lỗi hệ thống có mã request → kèm vào câu báo để người dùng gửi lại cho quản trị. */
function messageWithRequestId({ message, meta }: ApiError['error']): string {
  const requestId = meta?.[REQUEST_ID_META];
  return requestId ? messageRef('common.error.withId', { message, id: requestId }) : message;
}

export interface Page<T> {
  items: T[];
  meta: PageMeta;
}

function isPage<T>(body: unknown): body is ApiPage<T> {
  return typeof body === 'object' && body !== null && 'data' in body && 'meta' in body;
}

/** Câu cho một lỗi bất kỳ, có thể còn mang mã: lỗi API → câu của API; còn lại → lỗi kết nối. */
export function errorMessage(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : NETWORK_ERROR;
}

/** Đọc envelope danh sách `{ data: [], meta }`. */
export async function readPage<T>(res: Response): Promise<Page<T>> {
  const body: unknown = await res
    .clone()
    .json()
    .catch(() => null);
  if (res.ok && isPage<T>(body)) return { items: body.data, meta: body.meta };
  return readEnvelope<never>(res);
}

/** Đọc envelope `{ data }` / `{ error }` theo api-contract.md. */
export async function readEnvelope<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;

  const body: unknown = await res.json().catch(() => null);
  if (res.ok && body && typeof body === 'object' && 'data' in body) return (body as { data: T }).data;

  if (isApiError(body)) {
    throw new ApiRequestError(
      res.status,
      body.error.code,
      messageWithRequestId(body.error),
      body.error.details,
      body.error.meta,
    );
  }
  throw new ApiRequestError(res.status, ErrorCode.INTERNAL_ERROR, NETWORK_ERROR);
}

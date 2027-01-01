import { ApiRequestError } from './api-error';

/** Quá thời gian này mới gửi lại → coi là lần gửi mới, người dùng có thể cố ý gửi nội dung giống lần trước. */
const RETRY_WINDOW_MS = 5 * 60_000;

/** Lần gửi chưa biết kết quả: nội dung → khóa đã dùng. Chỉ nằm trong bộ nhớ của tab. */
const unanswered = new Map<string, { key: string; at: number }>();

/** API đã trả lời rõ ràng (4xx) → chắc chắn chưa tạo gì. Mất mạng / 5xx → chưa biết. */
const isAnswered = (error: unknown) => error instanceof ApiRequestError && error.status < 500;

/**
 * Gửi thao tác tạo kèm khóa chống trùng: lần trước chưa biết kết quả và nội dung không đổi → dùng lại
 * khóa cũ, API trả lại kết quả lần đầu thay vì tạo thêm.
 */
export async function withIdempotencyKey<T>(
  request: string,
  run: (key: string | undefined) => Promise<T>,
): Promise<T> {
  const now = Date.now();
  for (const [sent, { at }] of unanswered) if (now - at > RETRY_WINDOW_MS) unanswered.delete(sent);
  // Trang mở qua http (không phải localhost) không có `randomUUID` → gửi không khóa, như trước.
  const key = unanswered.get(request)?.key ?? globalThis.crypto.randomUUID?.();
  unanswered.delete(request);
  try {
    return await run(key);
  } catch (error) {
    if (key && !isAnswered(error)) unanswered.set(request, { key, at: Date.now() });
    throw error;
  }
}

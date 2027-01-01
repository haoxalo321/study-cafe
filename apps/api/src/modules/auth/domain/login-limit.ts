import { MINUTE_MS } from '@cafe/shared';

/** Sai chừng này lần trong khoảng `WINDOW_MS` thì phải chờ (spec 01 BR-9). */
export const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * MINUTE_MS;
const WAIT_MS = 15 * MINUTE_MS;

/**
 * Số phút còn phải chờ, 0 = được thử. `recent`: tối đa `MAX_ATTEMPTS` lần thử gần nhất, mới nhất đứng trước.
 * Lần bị chặn không được ghi lại nên không kéo dài thời gian chờ.
 */
export function minutesToWait(recent: readonly Date[], now: Date): number {
  const [latest] = recent;
  const oldest = recent[MAX_ATTEMPTS - 1];
  if (!latest || !oldest || latest.getTime() - oldest.getTime() > WINDOW_MS) return 0;
  return Math.max(0, Math.ceil((latest.getTime() + WAIT_MS - now.getTime()) / MINUTE_MS));
}

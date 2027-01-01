import { MINUTE_MS } from '@cafe/shared';
import { useSyncExternalStore } from 'react';

/** Một bộ đếm phút dùng chung cho mọi chỗ cần giờ hiện tại trên trang (không mỗi ô một `setInterval`). */
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  timer ??= setInterval(() => listeners.forEach((l) => l()), MINUTE_MS);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}
/** Làm tròn theo phút để snapshot ổn định giữa các lần render trong cùng phút. */
const currentMinute = () => Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;
/** Server không biết giờ trình duyệt → null: render giờ đầy đủ (giống nhau 2 phía, không lệch hydration). */
const serverMinute = () => null;

/** Thời điểm hiện tại, tự cập nhật mỗi phút; `null` lúc dựng ở server và lúc hydrate. */
export const useCurrentMinute = () => useSyncExternalStore(subscribe, currentMinute, serverMinute);

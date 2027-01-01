type HistoryGuard = (event: PopStateEvent) => void;

let guard: HistoryGuard | null = null;

/** Trang đang nhập dở muốn hỏi trước khi lùi / tiến. Trả hàm bỏ hỏi. */
export function guardHistory(next: HistoryGuard): () => void {
  guard = next;
  return () => {
    if (guard === next) guard = null;
  };
}

/**
 * Gọi một lần, trước khi Next chạy (`instrumentation-client.ts`): trình duyệt gọi các hàm nghe `popstate` theo thứ tự đăng ký, đăng
 * ký sau Next thì trang đã đổi mất rồi.
 */
export function watchHistory(): void {
  window.addEventListener('popstate', (event) => guard?.(event));
}

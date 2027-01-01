export type QueryValue = string | number | boolean | null | undefined;

/** Giá trị trống thì không ghi lên địa chỉ trang. */
const isBlank = (value: QueryValue) => value === undefined || value === null || value === '';

/**
 * Địa chỉ trang hiện tại sau khi đổi vài tham số, tham số khác giữ nguyên. Đọc địa chỉ ngay lúc gọi (không phụ thuộc
 * render) để nhiều thay đổi liên tiếp không ghi đè nhau. Dùng với `history.pushState` / `replaceState`.
 */
export function queryUrl(changes: Record<string, QueryValue>): string {
  const next = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(changes)) {
    if (isBlank(value)) next.delete(key);
    else next.set(key, String(value));
  }
  const query = next.toString();
  return query ? `${window.location.pathname}?${query}` : window.location.pathname;
}

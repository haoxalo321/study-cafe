/**
 * Bỏ các key có giá trị `undefined` — để áp patch (PATCH chỉ gửi field cần đổi) mà không ghi đè bằng undefined.
 * Dùng chung cho mọi entity có `update(patch)`.
 */
export function withoutUndefined<T extends object>(patch: T): Partial<T> {
  return Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined)) as Partial<T>;
}

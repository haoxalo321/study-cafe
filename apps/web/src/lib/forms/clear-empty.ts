/**
 * Form sửa đủ field: field tùy chọn bị để trống (schema tạo biến '' → undefined) → gửi `null` để API XÓA giá trị cũ
 * (schema sửa dùng `clearableText`/`clearable`). Không áp cho form PATCH chỉ gửi một phần field.
 */
export function clearEmpty<T extends object, K extends keyof T>(
  values: T,
  keys: readonly K[],
): Omit<T, K> & { [P in K]: Exclude<T[P], undefined> | null } {
  const result = { ...values } as Record<string, unknown>;
  for (const key of keys) result[key as string] = values[key] ?? null;
  return result as Omit<T, K> & { [P in K]: Exclude<T[P], undefined> | null };
}

'use client';

import { useState } from 'react';

/**
 * Giữ giá trị khác `null`/`undefined` gần nhất. Hộp thoại / khung trượt mở theo 1 giá trị (id, kết quả…) dùng giá trị
 * giữ lại để hiển thị: khi đóng, giá trị nguồn về rỗng nhưng nội dung không bị xóa (hiện khung tải / "0/0") trong lúc
 * hiệu ứng đóng còn chạy.
 */
export function useRetainedValue<T>(value: T | null | undefined): T | null | undefined {
  const [kept, setKept] = useState(value);
  // Cập nhật state ngay trong render khi giá trị đổi (mẫu "điều chỉnh state theo prop" của React) — không cần effect.
  if (value != null && value !== kept) setKept(value);
  return value ?? kept;
}

'use client';

import { useState } from 'react';

/** Trạng thái mở của hộp thoại: nơi gọi truyền `open` / `onOpenChange` (mở từ menu) thì dùng, không thì tự giữ (có `trigger`). */
export function useControllableOpen(
  open: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
): [boolean, (open: boolean) => void] {
  const [ownOpen, setOwnOpen] = useState(false);
  return [open ?? ownOpen, onOpenChange ?? setOwnOpen];
}

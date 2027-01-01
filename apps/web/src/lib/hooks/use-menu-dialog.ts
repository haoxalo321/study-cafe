'use client';

import { useState } from 'react';

/**
 * Hộp thoại mở từ menu ⋯: menu đóng là nội dung menu bị gỡ, nên hộp phải đặt ngoài menu và mở bằng state.
 * `openDialog(key)` ở mục menu, `{...dialogProps(key)}` ở hộp tương ứng. Mỗi lúc chỉ một hộp mở.
 */
export function useMenuDialog<K extends string>() {
  const [dialog, setDialog] = useState<K | null>(null);
  return {
    openDialog: (key: K) => setDialog(key),
    dialogProps: (key: K) => ({
      open: dialog === key,
      onOpenChange: (open: boolean) => setDialog(open ? key : null),
    }),
  };
}

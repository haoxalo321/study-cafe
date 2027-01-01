/** Đang gõ trong ô nhập → phím tắt một chữ (`/`, `j`, `k`, `?`) không được kích hoạt. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/** Đang mở hộp thoại / menu → phím tắt của trang không chạy (phím thuộc về lớp đang mở). */
export function isOverlayOpen(): boolean {
  return document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]') !== null;
}

/** Phím tắt một chữ: không kèm Ctrl/⌘/Alt, không gõ trong ô nhập, không có lớp phủ đang mở. */
export function isPlainShortcut(event: KeyboardEvent): boolean {
  return (
    !event.metaKey && !event.ctrlKey && !event.altKey && !isTypingTarget(event.target) && !isOverlayOpen()
  );
}

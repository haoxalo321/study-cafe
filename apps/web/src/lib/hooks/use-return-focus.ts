'use client';

import { useRef } from 'react';

const FOCUSABLE =
  ':is(a[href], button, input:not([type=hidden]), select, textarea, [tabindex="0"]):not(:disabled)';
const HELP_TIP = '[data-help-tip]';
const FIELD = ':is(input:not([type=hidden]), select, textarea):not(:disabled)';

function focusField(event: Event) {
  const field = event.target instanceof HTMLElement && event.target.querySelector<HTMLElement>(FIELD);
  if (!field) return;
  event.preventDefault();
  field.focus();
}

/** Hộp mở ra mà icon "?" đứng đầu → đưa con trỏ vào ô nhập / nút đầu tiên sau nó. */
function skipHelpTip(event: Event) {
  if (!(event.target instanceof HTMLElement)) return;
  if (!event.target.querySelector(FOCUSABLE)?.matches(HELP_TIP)) return;
  const next = event.target.querySelector<HTMLElement>(`${FOCUSABLE}:not(${HELP_TIP})`);
  if (!next) return;
  event.preventDefault();
  next.focus();
}

/** Hộp thoại → nơi đang đứng trước khi mở hộp đó. */
const openedFrom = new WeakMap<Element, Element>();

/** Nơi đang đứng. Đã mất vì nằm trong hộp thoại đóng trước đó thì lấy nơi mở hộp ấy (hộp thông tin → hộp nhập lý do). */
function returnTarget(previous: Element | null, dialog: Element | null | undefined) {
  const target = previous?.isConnected ? previous : dialog && openedFrom.get(dialog);
  // SVG: chỗ ngồi trên sơ đồ.
  const focusable = target instanceof HTMLElement || target instanceof SVGElement;
  return focusable && target.isConnected && target !== document.body ? target : undefined;
}

/**
 * Trả focus về nơi đang đứng trước khi mở hộp thoại. Radix chỉ trả về nút mở khai báo bằng `*Trigger`;
 * hộp mở từ menu ⋯ không có nút đó nên đóng xong mất vị trí bàn phím. Phần tử cũ không còn trên trang → để Radix tự xử lý.
 */
export function useReturnFocus({ firstField = false }: { firstField?: boolean } = {}) {
  const previous = useRef<Element | null>(null);
  const outer = useRef<Element | null | undefined>(null);
  return {
    onOpenAutoFocus: (event: Event) => {
      previous.current = document.activeElement;
      outer.current = previous.current?.closest('[role=dialog]');
      if (previous.current && event.target instanceof Element) openedFrom.set(event.target, previous.current);
      if (firstField) focusField(event);
      else skipHelpTip(event);
    },
    onCloseAutoFocus: (event: Event) => {
      const target = returnTarget(previous.current, outer.current);
      previous.current = null;
      if (!target) return;
      event.preventDefault();
      target.focus();
    },
  };
}

import { useSyncExternalStore } from 'react';

interface DiscardQuestion {
  isOpen: boolean;
  /** Trống = câu chung "Nội dung vừa nhập sẽ không được lưu". */
  description?: string;
}

const CLOSED: DiscardQuestion = { isOpen: false };
let question = CLOSED;
let resolveAnswer: ((discard: boolean) => void) | null = null;
const listeners = new Set<() => void>();

function show(next: DiscardQuestion) {
  question = next;
  for (const notify of listeners) notify();
}

/** Hỏi trước khi bỏ nội dung chưa lưu, trả `true` khi người dùng đồng ý bỏ. Dùng thay `window.confirm`. */
export function askDiscard(description?: string): Promise<boolean> {
  // Đang hỏi dở mà có câu hỏi mới: câu cũ coi như ở lại.
  resolveAnswer?.(false);
  show({ isOpen: true, description });
  return new Promise((resolve) => {
    resolveAnswer = resolve;
  });
}

export function answerDiscard(discard: boolean): void {
  const resolve = resolveAnswer;
  resolveAnswer = null;
  // Giữ câu chữ lúc hộp đang khép lại.
  show({ ...question, isOpen: false });
  resolve?.(discard);
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => void listeners.delete(notify);
}

/** Câu đang hỏi, cho hộp thoại `DiscardDialog`. */
export const useDiscardQuestion = () =>
  useSyncExternalStore(
    subscribe,
    () => question,
    () => CLOSED,
  );

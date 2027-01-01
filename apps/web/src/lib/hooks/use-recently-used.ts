import { useEffect, useState } from 'react';

const EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

/** Trang đang mở ở thẻ trước mặt và có người dùng trong `idleMs` gần nhất. Để trang bỏ không thì ngừng hỏi máy chủ. */
export function useRecentlyUsed(idleMs: number): boolean {
  const [used, setUsed] = useState(true);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const use = () => {
      clearTimeout(timer);
      if (document.hidden) {
        setUsed(false);
        return;
      }
      setUsed(true);
      timer = setTimeout(() => setUsed(false), idleMs);
    };
    use();
    for (const name of EVENTS) window.addEventListener(name, use, { passive: true });
    document.addEventListener('visibilitychange', use);
    return () => {
      clearTimeout(timer);
      for (const name of EVENTS) window.removeEventListener(name, use);
      document.removeEventListener('visibilitychange', use);
    };
  }, [idleMs]);

  return used;
}

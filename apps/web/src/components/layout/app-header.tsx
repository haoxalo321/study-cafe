'use client';

import { type ReactNode, useEffect, useState } from 'react';

/** Cuộn quá ngưỡng này (px) thì header coi là "đã cuộn" và có bóng. */
const SCROLLED_OFFSET = 4;

/** Thanh trên dính của khung ứng dụng. `data-scrolled` bật bóng khi nội dung đã cuộn dưới thanh. */
export function AppHeader({ className, children }: { className: string; children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > SCROLLED_OFFSET);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return (
    <header data-slot="app-header" data-scrolled={scrolled} className={className}>
      {children}
    </header>
  );
}

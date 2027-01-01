import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Link điều hướng "Xem tất cả / Xem thống kê đầy đủ…" ở đầu hoặc cuối khối: chữ màu chính + mũi tên — nhìn là biết
 * bấm được. Không dùng nút ghost chữ trơn cho việc này (trông như chữ thường).
 */
export function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="text-primary focus-visible:ring-ring/50 group/more inline-flex shrink-0 items-center gap-1 rounded-md text-sm font-medium underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:outline-none"
    >
      {children}
      <ArrowRight className="size-4 transition-transform group-hover/more:translate-x-0.5" aria-hidden />
    </Link>
  );
}

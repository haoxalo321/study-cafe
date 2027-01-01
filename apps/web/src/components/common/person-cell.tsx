import type { ReactNode } from 'react';
import { initialsOf } from '@/lib/format';

/** Ô người: avatar chữ viết tắt + tên + dòng phụ (email...). Dùng trong bảng và trang chi tiết. */
export function PersonCell({ name, sub }: { name: string; sub?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3 md:[td_&]:min-w-38">
      <span className="bg-primary/10 text-primary grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold">
        {initialsOf(name)}
      </span>
      <div className="min-w-0">
        <div className="notice-row-title wrap-break-word font-medium transition-colors">{name}</div>
        {sub && <div className="text-muted-foreground wrap-break-word text-xs">{sub}</div>}
      </div>
    </div>
  );
}

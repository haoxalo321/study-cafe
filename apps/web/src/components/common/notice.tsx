import { Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Khung lưu ý. `role="status"` để trình đọc màn hình đọc khi nội dung xuất hiện. */
export function Notice({
  children,
  className,
  alert = false,
}: {
  children: ReactNode;
  className?: string;
  /** Việc vừa làm không thành công: đọc ngay thay vì chờ. */
  alert?: boolean;
}) {
  return (
    <div
      role={alert ? 'alert' : 'status'}
      data-slot="notice"
      className={cn(
        'flex items-start gap-2 rounded-lg border border-warning/25 bg-warning-soft px-4 py-3 text-sm text-foreground [&>svg]:text-warning',
        className,
      )}
    >
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

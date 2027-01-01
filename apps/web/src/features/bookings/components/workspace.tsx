import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Trang Giữ chỗ trên màn hình rộng: nội dung bên trái, sơ đồ bên phải đứng yên khi cuộn. */
export const WORKSPACE_CLASS = 'xl:grid xl:grid-cols-[23rem_minmax(0,1fr)] xl:items-start xl:gap-4';

export function MapColumn({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('min-w-0 xl:sticky xl:top-20', className)}>{children}</div>;
}

'use client';

import type { ComponentProps } from 'react';
import { EdgeFades } from '@/components/common/edge-fades';
import { TabsList } from '@/components/ui/tabs';
import { useScrollEdges } from '@/lib/hooks/use-scroll-edges';
import { cn } from '@/lib/utils';

/**
 * Thanh tab của trang (kiểu gạch chân) — mọi trang chi tiết dùng chung 1 kiểu (user góp ý 2026-12-10).
 * Màn hẹp: ẩn icon, cuộn ngang nếu thiếu chỗ — thanh cuộn ẩn nên mép có lớp mờ khi còn tab khuất.
 */
export function PageTabsList({ className, ...props }: Omit<ComponentProps<typeof TabsList>, 'variant'>) {
  const { scroller, setScroller, canLeft, canRight } = useScrollEdges();
  return (
    <div className="relative max-w-full">
      <EdgeFades scroller={scroller} canLeft={canLeft} canRight={canRight} />
      <TabsList
        ref={setScroller}
        variant="line"
        className={cn(
          'h-10! max-w-full pointer-coarse:h-12! justify-start overflow-x-auto overflow-y-hidden border-b-0 [scrollbar-width:none] max-sm:[&_svg]:hidden',
          className,
        )}
        {...props}
      />
    </div>
  );
}

/** Class mục của thanh tab trang (gạch chân) — cho link mục lục (`SectionNav`) trông giống `PageTabsList`. */
export const PAGE_TAB_ITEM_CLASS =
  'relative inline-flex h-10 items-center px-3 text-sm font-medium whitespace-nowrap transition-colors pointer-coarse:h-12 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground after:transition-opacity';
export const PAGE_TAB_ITEM_ACTIVE_CLASS = 'text-foreground after:opacity-100';
export const PAGE_TAB_ITEM_IDLE_CLASS = 'text-foreground/70 hover:text-foreground after:opacity-0';

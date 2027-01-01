'use client';

import { formatSort, parseSort, SortDirection } from '@cafe/shared';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { TableHead } from '@/components/ui/table';
import type { SortingState } from '@/lib/hooks/use-list-params';
import { cn } from '@/lib/utils';

const ARIA_SORT = { [SortDirection.ASC]: 'ascending', [SortDirection.DESC]: 'descending' } as const;

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/**
 * Tiêu đề cột bấm được để sắp xếp (mẫu bảng dữ liệu IBM Carbon): chưa sắp xếp → tăng dần → giảm dần → bỏ.
 * Cột sắp xếp được luôn có biểu tượng hai chiều; cột đang sắp xếp đổi màu, có mũi tên chỉ chiều và `aria-sort`
 *. `by`: sắp xếp theo gì, khi khác tiêu đề cột ("Thời gian" → "ngày kết thúc").
 * Trạng thái nằm trên URL (`?sort=`) qua `useListParams().sorting`.
 */
export function SortableHead({
  field,
  by,
  sort,
  onSortChange,
  className,
  align,
  children,
}: SortingState & {
  field: string;
  by?: string;
  className?: string;
  /** Cột số canh phải: icon sắp xếp đứng trước chữ để chữ thẳng hàng với số. */
  align?: 'right';
  children: string;
}) {
  const t = useTranslations('common.sort');
  const direction = parseSort(sort, [field])?.direction;

  function cycle() {
    if (!direction) onSortChange(formatSort({ field, direction: SortDirection.ASC }));
    else if (direction === SortDirection.ASC)
      onSortChange(formatSort({ field, direction: SortDirection.DESC }));
    else onSortChange(undefined);
  }

  const Icon =
    direction === SortDirection.ASC ? ArrowUp : direction === SortDirection.DESC ? ArrowDown : ChevronsUpDown;
  // Nằm trong dòng chữ: tên cột dài xuống hai dòng thì biểu tượng vẫn sát chữ.
  const icon = (
    <Icon
      aria-hidden
      className={cn(
        'inline size-3.5 align-[-0.15em] transition-opacity',
        align === 'right' ? 'mr-1' : 'ml-1',
        !direction && 'opacity-60 group-hover/sort:opacity-100',
      )}
    />
  );
  return (
    <TableHead
      aria-sort={direction ? ARIA_SORT[direction] : undefined}
      className={cn(align === 'right' && 'text-right', className)}
    >
      <button
        type="button"
        onClick={cycle}
        // Nói rõ lần nhấn tiếp theo sẽ làm gì.
        title={t(`next.${direction ?? 'none'}`, { by: lowerFirst(by ?? children) })}
        className={cn(
          'group/sort hover:text-foreground focus-visible:ring-ring/50 -mx-1.5 min-h-6 rounded px-1.5 text-left uppercase outline-none focus-visible:ring-3',
          direction && 'text-primary hover:text-primary',
          align === 'right' && 'text-right',
        )}
      >
        {align === 'right' && icon}
        {children}
        {align !== 'right' && icon}
      </button>
    </TableHead>
  );
}

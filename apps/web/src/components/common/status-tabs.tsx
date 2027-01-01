'use client';

import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { CountValue } from '@/components/common/count-value';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Count } from '@/lib/hooks/use-counts';
import { useFittingItems } from '@/lib/hooks/use-fitting-items';
import { cn } from '@/lib/utils';

const TAB_CLASS =
  'focus-visible:ring-ring/50 relative h-11 shrink-0 items-center gap-2 rounded-lg px-2.5 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-inset';
const IDLE_CLASS = 'text-muted-foreground hover:text-foreground';

export interface StatusTab {
  key: string;
  /** Thẻ "Tất cả" tự có tên. */
  label?: string;
  count: Count;
  active: boolean;
  onSelect: () => void;
}

/**
 * Hàng thẻ trạng thái ở đầu khung bảng, kèm số lượng — truyền vào `ListCard tabs`.
 * Luôn một hàng, không cuộn ngang ở mọi bề rộng (chuột thường không cuộn ngang được): thẻ không đủ chỗ vào menu
 * "Trạng thái khác" kèm số lượng, thẻ đang chọn luôn nhìn thấy.
 * Mọi số hiện cùng lúc: còn 1 số chưa về thì cả hàng là khung xám, để các thẻ không giãn ra lần lượt.
 */
export function StatusTabs({
  items,
  label,
  moreLabel,
}: {
  items: StatusTab[];
  label: string;
  /** Tên menu chứa các thẻ không đủ chỗ. */
  moreLabel?: string;
}) {
  const t = useTranslations('common.list');
  const loading = items.some(({ count }) => count === undefined);
  const { setRow, hidden } = useFittingItems(
    items.map(({ key, active }) => ({ key, pinned: active })),
    '',
  );
  const tucked = items.filter(({ key }) => hidden.includes(key));

  return (
    <div
      ref={setRow}
      role="group"
      aria-label={label}
      aria-busy={loading}
      className="flex overflow-hidden border-b px-3 max-md:px-1"
    >
      {items.map(({ key, label: text, count, active, onSelect }) => (
        <button
          key={key}
          data-fit={key}
          type="button"
          aria-pressed={active}
          onClick={onSelect}
          className={cn(
            TAB_CLASS,
            'after:bg-primary inline-flex after:absolute after:inset-x-0 after:bottom-0 after:h-0.5',
            hidden.includes(key) && 'hidden',
            active ? 'text-primary font-medium after:opacity-100' : cn(IDLE_CLASS, 'after:opacity-0'),
          )}
        >
          {text ?? t('all')}
          <CountBadge value={loading ? undefined : count} active={active} />
        </button>
      ))}
      {tucked.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger
            data-fit-more
            className={cn(TAB_CLASS, IDLE_CLASS, 'data-[state=open]:text-foreground inline-flex')}
          >
            <span className="max-sm:sr-only">{moreLabel ?? t('moreStatuses')}</span>
            <span aria-hidden className="sm:hidden">
              {t('more')}
            </span>
            <ChevronDown className="size-4" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52">
            {tucked.map(({ key, label: text, count, onSelect }) => (
              <DropdownMenuItem
                key={key}
                onSelect={onSelect}
                className="min-h-9 justify-between max-md:min-h-11 gap-4 px-2.5"
              >
                {text ?? t('all')}
                <CountBadge value={loading ? undefined : count} />
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

/** Số lượng cạnh nhãn của thẻ trạng thái / nút lọc. */
export function CountBadge({ value, active }: { value: Count; active?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-medium tabular-nums',
        active ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
      )}
    >
      <CountValue value={value} />
    </span>
  );
}

/** Thẻ "Tất cả" + 1 thẻ cho mỗi giá trị của bộ lọc trạng thái. `total` / `countOf` lấy từ `useListCounts`. */
export function statusTabs<V extends string>({
  values,
  label,
  current,
  onSelect,
  total,
  countOf,
}: {
  values: readonly V[];
  label: (value: V) => string;
  current: V | undefined;
  onSelect: (value: V | undefined) => void;
  total: Count;
  countOf: (value: V) => Count;
}): StatusTab[] {
  return [
    {
      key: 'all',
      count: total,
      active: current === undefined,
      onSelect: () => onSelect(undefined),
    },
    ...values.map((v) => ({
      key: v,
      label: label(v),
      count: countOf(v),
      active: current === v,
      onSelect: () => onSelect(v),
    })),
  ];
}

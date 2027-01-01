'use client';

import { formatSort, SORT_DIRECTIONS, SortDirection } from '@cafe/shared';
import { ArrowDown, ArrowDownUp, ArrowUp, SlidersHorizontal } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import {
  FILTER_ACTIVE_CLASS,
  FILTER_CONTROL_CLASS,
  FILTER_IDLE_CLASS,
  type ListFilter,
} from '@/components/common/list-filters';
import { OptionSelect } from '@/components/common/option-select';
import { CountBadge } from '@/components/common/status-tabs';
import { Button } from '@/components/ui/button';
import { useFittingItems } from '@/lib/hooks/use-fitting-items';
import type { SortingState } from '@/lib/hooks/use-list-params';
import { cn } from '@/lib/utils';

/**
 * Thanh lọc chuẩn của danh sách (D) — truyền vào `ListCard toolbar`: ô tìm kiếm, bộ lọc, "Bộ lọc khác",
 * "Xóa bộ lọc". Bộ lọc `extra`, hoặc không đủ chỗ trên một hàng, nằm trong "Bộ lọc khác"; đang bật luôn nhìn thấy.
 * Điện thoại: ô tìm kiếm hết chiều ngang, bộ lọc ẩn sau nút "Bộ lọc (n)", có nút "Sắp xếp" vì thẻ dòng không có tiêu đề cột.
 */
export function ListToolbar({
  search,
  filters,
  onClear,
  sorting,
  sortLabels,
}: {
  search?: ReactNode;
  filters: ListFilter[];
  /** Nhấn "Xóa bộ lọc". Nút chỉ hiển thị khi có bộ lọc trong `filters` đang bật; từ khóa có nút × riêng trong ô tìm kiếm. */
  onClear: () => void;
  sorting?: SortingState;
  /** Tên của từng cột sắp xếp được, cùng map truyền cho `SortableHead by`. */
  sortLabels?: Record<string, string>;
}) {
  const t = useTranslations('common.list');
  // Điện thoại: mở / đóng cả nhóm bộ lọc. Máy tính: hiện / ẩn bộ lọc ít dùng.
  const [openOnPhone, setOpenOnPhone] = useState(false);
  const [showExtra, setShowExtra] = useState(false);
  const activeCount = filters.filter((f) => f.active).length;
  const isExtra = (f: ListFilter) => Boolean(f.extra) && !f.active;
  const hasExtra = filters.some(isExtra);
  const { setRow, hidden } = useFittingItems(
    filters.filter((f) => !isExtra(f)).map((f) => ({ key: f.key, pinned: f.active })),
    String(activeCount > 0),
  );
  const tucked = (f: ListFilter) => !showExtra && (isExtra(f) || hidden.includes(f.key));

  return (
    <div ref={setRow} className="flex w-full flex-wrap items-center gap-2">
      {search && (
        <span data-fit-fixed className="inline-flex max-sm:w-full">
          {search}
        </span>
      )}
      <div className="flex w-full gap-2 md:hidden">
        {filters.length > 0 && (
          <button
            type="button"
            aria-expanded={openOnPhone}
            onClick={() => setOpenOnPhone((v) => !v)}
            className={cn(
              FILTER_CONTROL_CLASS,
              FILTER_IDLE_CLASS,
              'aria-expanded:bg-muted flex-1 justify-center gap-2',
            )}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            {t('filters')}
            {activeCount > 0 && <CountBadge value={activeCount} active />}
          </button>
        )}
        {sorting && sortLabels && <PhoneSort sorting={sorting} labels={sortLabels} />}
      </div>
      <div className={cn('flex flex-wrap items-center gap-2 md:contents', !openOnPhone && 'max-md:hidden')}>
        {filters.map((f) => (
          <span
            key={f.key}
            data-fit={f.key}
            className={cn('max-w-full max-md:contents md:inline-flex', tucked(f) && 'md:hidden')}
          >
            {f.node}
          </span>
        ))}
        {(hasExtra || hidden.length > 0 || showExtra) && (
          <Button
            variant="outline"
            data-fit-more={hasExtra ? 'always' : 'auto'}
            aria-expanded={showExtra}
            onClick={() => setShowExtra((v) => !v)}
            className="max-md:hidden"
          >
            <SlidersHorizontal aria-hidden />
            {t(showExtra ? 'fewerFilters' : 'moreFilters')}
          </Button>
        )}
        {activeCount > 0 && (
          <Button data-fit-fixed variant="link" onClick={onClear} className="px-1.5 max-md:h-10">
            {t('clear')}
          </Button>
        )}
      </div>
    </div>
  );
}

/** Chọn cột và chiều sắp xếp trên điện thoại. */
function PhoneSort({ sorting, labels }: { sorting: SortingState; labels: Record<string, string> }) {
  const t = useTranslations('common.sort');
  const options = Object.entries(labels).flatMap(([field, name]) =>
    SORT_DIRECTIONS.map((direction) => ({
      value: formatSort({ field, direction }),
      label: t(`option.${direction}`, { name }),
      name,
      direction,
    })),
  );
  const current = options.find((o) => o.value === sorting.sort);
  const Icon = !current ? ArrowDownUp : current.direction === SortDirection.ASC ? ArrowUp : ArrowDown;
  return (
    <OptionSelect
      value={current?.value}
      onChange={sorting.onSortChange}
      options={options}
      allLabel={t('default')}
      trigger={
        <button
          type="button"
          className={cn(
            FILTER_CONTROL_CLASS,
            'min-w-0 flex-1 justify-center gap-2 px-2.5',
            current ? FILTER_ACTIVE_CLASS : FILTER_IDLE_CLASS,
          )}
        >
          <Icon className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{current ? current.name : t('label')}</span>
          {current && <span className="sr-only">{t(`current.${current.direction}`)}</span>}
        </button>
      }
    />
  );
}

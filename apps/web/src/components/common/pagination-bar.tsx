'use client';

import type { PageMeta } from '@cafe/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useId } from 'react';
import { Button } from '@/components/ui/button';
import { PAGE_SIZE_OPTIONS } from '@/lib/hooks/use-list-params';
import { OptionSelect } from './option-select';

const PAGE_SIZE_CHOICES = PAGE_SIZE_OPTIONS.map((size) => ({ value: String(size), label: String(size) }));

/**
 * Thanh phân trang — đặt ở `footer` của ListCard. Có `onPageSizeChange` → thêm ô "Số dòng mỗi trang"
 * (mẫu bảng dữ liệu của các design system lớn, vd IBM Carbon). Bảng con trong trang chi tiết có thể bỏ qua.
 */
export function PaginationBar({
  meta,
  onPageChange,
  onPageSizeChange,
}: {
  meta?: PageMeta;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}) {
  const t = useTranslations('common.page');
  const sizeId = useId();
  const lastPage = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;
  // Trang đang mở không còn dòng nào (vừa xóa dòng cuối của trang cuối, link cũ) → về trang cuối còn dữ liệu.
  const overshoot = !!meta && meta.page > lastPage;
  useEffect(() => {
    if (overshoot) onPageChange(lastPage);
  }, [overshoot, lastPage, onPageChange]);
  if (!meta || meta.total === 0) return null;
  const from = (meta.page - 1) * meta.pageSize + 1;
  const to = Math.min(meta.page * meta.pageSize, meta.total);
  // Bảng con (không chọn số dòng) vừa 1 trang: không có gì để chuyển trang, số tổng đã ở mô tả khối → ẩn thanh.
  if (lastPage === 1 && !onPageSizeChange) return null;

  return (
    <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-5 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {onPageSizeChange && (
          <span className="flex items-center gap-2">
            <label htmlFor={sizeId} className="text-xs">
              {t('size')}
            </label>
            <OptionSelect
              id={sizeId}
              value={String(meta.pageSize)}
              onChange={(v) => v && onPageSizeChange(Number(v))}
              options={PAGE_SIZE_CHOICES}
              className="h-8 w-20"
            />
          </span>
        )}
        <span aria-live="polite">
          {t.rich('range', {
            from,
            to,
            total: meta.total,
            b: (chunks: ReactNode) => <span className="text-foreground font-medium">{chunks}</span>,
          })}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="mr-2 text-xs">{t('position', { page: meta.page, last: lastPage })}</span>
        <Button
          variant="outline"
          size="icon-sm"
          className="pointer-coarse:size-11"
          aria-label={t('previous')}
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          className="pointer-coarse:size-11"
          aria-label={t('next')}
          disabled={meta.page >= lastPage}
          onClick={() => onPageChange(meta.page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

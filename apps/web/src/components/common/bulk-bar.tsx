'use client';

import { useTranslations } from 'next-intl';
import type { ComponentProps, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { TableHead } from '@/components/ui/table';
import type { RowSelection } from '@/lib/hooks/use-row-selection';
import { cn } from '@/lib/utils';

/**
 * Hàng thao tác với nhiều dòng, ngay trên bảng — truyền vào `ListCard bulk`. Luôn hiện tên các việc làm được;
 * chưa chọn dòng nào thì nút mờ, để người dùng biết có chức năng đó. Đã chọn thì hàng này đứng yên khi cuộn.
 */
export function BulkBar<T extends { id: string }>({
  selection,
  noun,
  hint,
  children,
}: {
  selection: RowSelection<T>;
  /** Tên một dòng, vd "tài khoản". */
  noun: string;
  /** Thay câu mặc định khi chưa chọn dòng nào, hoặc nói vì sao nút vẫn mờ. */
  hint?: ReactNode;
  /** Các `BulkButton` (thường bọc trong hộp thoại). */
  children: ReactNode;
}) {
  const t = useTranslations('common.bulk');
  const count = selection.selected.length;
  const idle = t(selection.selectableCount > 0 ? 'idle' : 'nothing', { noun });
  return (
    <div
      role="group"
      aria-label={t('group', { noun })}
      className={cn(
        'flex flex-wrap items-center gap-2 border-b px-5 py-2 max-md:px-4 print:hidden',
        // Nền đặc (tô nhạt đè lên màu thẻ) vì các dòng cuộn bên dưới.
        count > 0 && 'bg-card from-primary/5 to-primary/5 sticky top-16 z-10 bg-linear-to-r',
      )}
    >
      <div className="flex min-h-7 items-center gap-2 text-sm max-md:w-full">
        <span className="-ml-1 md:hidden">
          <SelectBox
            label={t('selectPage', { noun })}
            checked={selection.allOnPage}
            indeterminate={selection.someOnPage}
            disabled={selection.selectableCount === 0}
            onChange={selection.togglePage}
          />
        </span>
        <span aria-live="polite" className={count > 0 ? 'font-medium tabular-nums' : 'text-muted-foreground'}>
          {count > 0 ? t('selected', { count }) : hint || idle}
        </span>
        {count > 0 && (
          <Button variant="link" size="sm" className="px-1 max-md:h-10" onClick={selection.clear}>
            {t('clear')}
          </Button>
        )}
        {count > 0 && hint && <span className="text-muted-foreground max-md:hidden">{hint}</span>}
      </div>
      {/* Điện thoại: một hàng, thiếu chỗ thì vuốt ngang, để hàng này không che nhiều bảng khi đứng yên. */}
      <div className="flex items-center gap-2 max-md:-mx-4 max-md:w-[calc(100%+2rem)] max-md:overflow-x-auto max-md:px-4 max-md:[scrollbar-width:none] md:ml-auto md:flex-wrap">
        {children}
      </div>
    </div>
  );
}

/** Nút trên `BulkBar`: mờ khi không có dòng phù hợp; chỉ hợp với một phần số đã chọn thì ghi số, vd "Tạo tài khoản (7)". */
export function BulkButton({
  count,
  total,
  children,
  ...props
}: {
  /** Số dòng đã chọn mà việc này làm được. */
  count: number;
  /** Tổng số dòng đã chọn. */
  total: number;
} & ComponentProps<typeof Button>) {
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={count === 0}
      {...props}
      className={cn('disabled:opacity-70 max-md:h-10', props.className)}
    >
      {children}
      {count > 0 && count < total && <span className="tabular-nums">({count})</span>}
    </Button>
  );
}

/** Ô chọn trong bảng. Bọc `<label>` để vùng nhấn rộng 40 px; `LinkRow` bỏ qua cú nhấn vào label nên không mở chi tiết. */
export function SelectBox({
  label,
  checked,
  indeterminate = false,
  disabled = false,
  onChange,
  children,
}: {
  label: string;
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: () => void;
  /** Chữ cạnh ô chọn (dạng thẻ trên điện thoại). */
  children?: ReactNode;
}) {
  return (
    <label
      className={cn(
        'inline-flex min-h-10 cursor-pointer items-center gap-2 align-middle has-disabled:cursor-not-allowed',
        children
          ? '-m-2 max-md:mx-0 max-md:pr-2 md:min-w-10 md:justify-center'
          : '-m-2 min-w-10 justify-center',
      )}
    >
      <input
        type="checkbox"
        aria-label={label}
        className="accent-primary size-4 cursor-pointer disabled:cursor-not-allowed"
        checked={checked}
        disabled={disabled}
        ref={(el) => {
          if (el) el.indeterminate = indeterminate;
        }}
        onChange={onChange}
      />
      {children}
    </label>
  );
}

/** Ô "chọn tất cả" ở tiêu đề cột đầu. */
export function SelectAllHead<T extends { id: string }>({
  selection,
  noun,
}: {
  selection: RowSelection<T>;
  noun: string;
}) {
  const t = useTranslations('common.bulk');
  return (
    <TableHead className="w-10">
      <SelectBox
        label={t('selectPage', { noun })}
        checked={selection.allOnPage}
        indeterminate={selection.someOnPage}
        disabled={selection.selectableCount === 0}
        onChange={selection.togglePage}
      />
    </TableHead>
  );
}

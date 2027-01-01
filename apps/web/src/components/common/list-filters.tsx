'use client';

import { Check, ChevronDown, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ComponentProps, type ReactNode, useRef } from 'react';
import { type Option, OptionSelect } from '@/components/common/option-select';
import { SearchInput } from '@/components/common/search-input';
import { CountBadge } from '@/components/common/status-tabs';
import type { Count } from '@/lib/hooks/use-counts';
import { cn } from '@/lib/utils';

/** Khung chung của mọi nút trên thanh lọc: 32 px, điện thoại 40 px. */
export const FILTER_CONTROL_CLASS =
  'inline-flex h-8 items-center rounded-lg border text-sm whitespace-nowrap transition-colors max-md:h-10';
export const FILTER_IDLE_CLASS = 'border-input hover:bg-muted';
export const FILTER_ACTIVE_CLASS = 'border-primary/40 bg-primary/5 text-primary';
const FOCUS_CLASS = 'outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

/** Một bộ lọc trên `ListToolbar`. Tạo bằng `selectFilter` / `toggleFilter`; loại khác thì tự dựng `node`. */
export interface ListFilter {
  key: string;
  active: boolean;
  /** Ít dùng: nằm trong "Bộ lọc khác" khi chưa bật. */
  extra?: boolean;
  node: ReactNode;
}

interface FilterSelectProps<V extends string> extends Pick<
  ComponentProps<typeof OptionSelect<V>>,
  'onSearch' | 'loading' | 'searchPlaceholder'
> {
  /** Tên bộ lọc, vd "Người hướng dẫn". */
  label: string;
  value: V | undefined;
  onChange: (value: V | undefined) => void;
  options: Option<V>[];
}

/** Bộ lọc nhiều lựa chọn: chưa chọn ghi tên, đã chọn ghi "Tên: giá trị" và có × để bỏ. */
export function FilterSelect<V extends string>({ label, value, options, ...select }: FilterSelectProps<V>) {
  const t = useTranslations('common.list');
  const triggerRef = useRef<HTMLButtonElement>(null);
  const active = value !== undefined;
  const option = options.find((o) => o.value === value);
  const selected = option?.short ?? option?.label;
  return (
    <span className={cn(FILTER_CONTROL_CLASS, 'max-w-80', active ? FILTER_ACTIVE_CLASS : FILTER_IDLE_CLASS)}>
      <OptionSelect
        value={value}
        options={options}
        allLabel={t('all')}
        {...select}
        trigger={
          <button
            ref={triggerRef}
            type="button"
            title={active && selected ? `${label}: ${selected}` : undefined}
            className={cn(
              FOCUS_CLASS,
              'inline-flex h-full min-w-0 items-center gap-1.5 rounded-lg pl-2.5',
              active ? 'pr-1' : 'pr-2',
            )}
          >
            {active ? (
              <span className="min-w-0 truncate">
                {label}: <span className="font-medium">{selected ?? '…'}</span>
              </span>
            ) : (
              <>
                {label}
                <ChevronDown className="text-muted-foreground size-4 shrink-0" aria-hidden />
              </>
            )}
          </button>
        }
      />
      {active && (
        <button
          type="button"
          aria-label={t('removeFilter', { label })}
          onClick={() => {
            // Nút × biến mất ngay sau đó → trả con trỏ bàn phím về nút lọc.
            triggerRef.current?.focus();
            select.onChange(undefined);
          }}
          className={cn(
            FOCUS_CLASS,
            'hover:bg-primary/10 mr-0.5 inline-flex size-6.5 shrink-0 items-center justify-center rounded-md max-md:size-9',
          )}
        >
          <X className="size-3.5" aria-hidden />
        </button>
      )}
    </span>
  );
}

interface FilterToggleProps {
  label: string;
  active: boolean;
  onToggle: () => void;
  count?: Count;
  /** Nói rõ hơn khi rê chuột, vd "Kết thúc trong 14 ngày tới". */
  hint?: string;
}

/** Bộ lọc chỉ có một lựa chọn: nút bật / tắt. Có `count` → hiện số lượng như thẻ trạng thái. */
export function FilterToggle({ label, active, onToggle, hint, ...rest }: FilterToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      title={hint}
      onClick={onToggle}
      className={cn(
        FILTER_CONTROL_CLASS,
        FOCUS_CLASS,
        'gap-1.5 px-2.5',
        active ? FILTER_ACTIVE_CLASS : FILTER_IDLE_CLASS,
      )}
    >
      {active && <Check className="size-4 shrink-0" aria-hidden />}
      {label}
      {'count' in rest && <CountBadge value={rest.count} active={active} />}
    </button>
  );
}

export function selectFilter<V extends string>({
  extra,
  ...props
}: FilterSelectProps<V> & { extra?: boolean }): ListFilter {
  return {
    key: props.label,
    active: props.value !== undefined,
    extra,
    node: <FilterSelect {...props} />,
  };
}

export function toggleFilter({ extra, ...props }: FilterToggleProps & { extra?: boolean }): ListFilter {
  return { key: props.label, active: props.active, extra, node: <FilterToggle {...props} /> };
}

/** Bộ lọc nhập chữ ngắn, vd khóa "K47". */
export function textFilter({
  label,
  value,
  onChange,
  placeholder,
  extra,
}: {
  label: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  placeholder: string;
  extra?: boolean;
}): ListFilter {
  return {
    key: label,
    active: Boolean(value),
    extra,
    node: (
      <SearchInput
        value={value ?? ''}
        onChange={(v) => onChange(v.trim() || undefined)}
        placeholder={placeholder}
        className="w-44 max-sm:w-full"
      />
    ),
  };
}

/** Bộ lọc chỉ đến từ liên kết ở màn khác (không có ô chọn): hiện để người dùng thấy và bỏ được. */
export function linkFilter({ key, ...props }: LinkFilterProps & { key: string }): ListFilter {
  return { key, active: true, node: <LinkFilter {...props} /> };
}

interface LinkFilterProps {
  label: string;
  onRemove: () => void;
}

function LinkFilter({ label, onRemove }: LinkFilterProps) {
  const t = useTranslations('common.list');
  return (
    <button
      type="button"
      aria-label={t('removeFilter', { label })}
      onClick={onRemove}
      className={cn(FILTER_CONTROL_CLASS, FOCUS_CLASS, FILTER_ACTIVE_CLASS, 'max-w-full gap-1.5 px-2.5')}
    >
      <span className="truncate">{label}</span>
      <X className="size-3.5 shrink-0" aria-hidden />
    </button>
  );
}

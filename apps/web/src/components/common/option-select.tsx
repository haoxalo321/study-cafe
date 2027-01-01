'use client';

import { foldText } from '@cafe/shared';
import { CheckIcon, ChevronDownIcon, SearchIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type ReactElement, useId, useMemo, useRef, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export interface Option<V extends string = string> {
  value: V;
  label: string;
  /** Tên gọn trên nút lọc đang bật, khi `label` kèm thông tin phụ (email, mã số). */
  short?: string;
  /** Dòng phụ dưới nhãn trong danh sách, tìm theo chữ này cũng ra. */
  detail?: string;
}

/** Lựa chọn khớp từ khóa (`term` đã qua `foldText`): khớp nhãn đứng trước, chỉ khớp dòng phụ đứng sau. */
export function searchOptions<T extends Pick<Option, 'label' | 'detail'>>(options: T[], term: string): T[] {
  const byLabel = options.filter(({ label }) => foldText(label).includes(term));
  const byDetail = options.filter(
    (o) => !byLabel.includes(o) && !!o.detail && foldText(o.detail).includes(term),
  );
  return [...byLabel, ...byDetail];
}

/** Biến map nhãn thành danh sách lựa chọn. */
export function optionsFrom<V extends string>(labels: Record<V, string>): Option<V>[] {
  return (Object.entries(labels) as [V, string][]).map(([value, label]) => ({ value, label }));
}

/**
 * Từ số lựa chọn này trở lên mới hiện ô tìm (danh sách món, nhân viên...). Danh sách ngắn (trạng thái, hình thức)
 * nhìn là thấy hết — thêm ô tìm chỉ làm chậm thao tác.
 */
const SEARCHABLE_MIN_OPTIONS = 8;

export const OptionDetail = ({ children }: { children?: string }) =>
  children ? <span className="text-muted-foreground block text-xs">{children}</span> : null;

type Item<V extends string> = { value: V | undefined; label: string; detail?: string };

/** Một dòng trong danh sách chọn. */
export function OptionRow({
  id,
  option,
  selected,
  active,
  onActive,
  onPick,
}: {
  id: string;
  option: Pick<Option, 'label' | 'detail'>;
  selected: boolean;
  active: boolean;
  onActive: () => void;
  onPick: () => void;
}) {
  return (
    <div
      id={id}
      role="option"
      aria-selected={selected}
      onMouseMove={onActive}
      onClick={onPick}
      className={cn(
        'relative flex cursor-default items-center rounded-md py-1.5 pr-8 pl-2 text-sm select-none',
        active && 'bg-accent text-accent-foreground',
      )}
    >
      <span className="min-w-0">
        {option.label}
        <OptionDetail>{option.detail}</OptionDetail>
      </span>
      {selected && <CheckIcon className="absolute right-2 size-4" aria-hidden />}
    </div>
  );
}

/**
 * Ô chọn dùng chung (mọi drop list của web). `allLabel` có giá trị → thêm lựa chọn "tất cả" (onChange nhận undefined).
 * Danh sách dài có ô tìm: gõ không cần dấu ("da nang" khớp "Đà Nẵng"), ↑/↓ di chuyển, Enter chọn, Esc đóng.
 * Mẫu ARIA combobox + listbox; giữ API cũ (value/onChange/options) nên nơi dùng không đổi.
 * Danh sách lấy theo từ khóa từ API → truyền `onSearch` (luôn có ô tìm, không lọc lại phía trình duyệt — API
 * có thể khớp trường không nằm trong nhãn, vd email) + `loading`. Không đặt ô tìm riêng cạnh ô chọn.
 * Chỉ chọn được giá trị trong danh sách. Cho nhập giá trị khác thì dùng `SuggestInput`.
 */
export function OptionSelect<V extends string>({
  value,
  onChange,
  options,
  placeholder,
  allLabel,
  disabled,
  id,
  onSearch,
  loading,
  searchPlaceholder,
  trigger,
  // Mặc định rộng theo nhãn (ô lọc trên thanh công cụ); nhãn quá dài → "…" + title. Form truyền `w-full`.
  className = 'w-fit min-w-36 max-w-72',
  invalid,
  'aria-describedby': describedBy,
}: {
  value: V | undefined;
  onChange: (value: V | undefined) => void;
  options: Option<V>[];
  placeholder?: string;
  allLabel?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
  /** Tìm phía API: nhận từ khóa mỗi lần gõ (nơi gọi tự debounce), `''` khi mở lại. */
  onSearch?: (query: string) => void;
  /** Đang tải lựa chọn theo từ khóa. */
  loading?: boolean;
  /** Gợi ý ô tìm — nêu được tìm theo gì khi `onSearch` khớp cả trường ngoài nhãn. */
  searchPlaceholder?: string;
  /** Nút mở khác kiểu ô chọn mặc định (nút lọc, nút sắp xếp). Phải là `<button>`; `id`, `className` không áp dụng. */
  trigger?: ReactElement;
  /** Giá trị đang chọn không hợp lệ: viền đỏ. Câu lỗi nối qua `aria-describedby`. */
  invalid?: boolean;
  'aria-describedby'?: string;
}) {
  const t = useTranslations('common.pick');
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const remote = onSearch !== undefined;
  const searchable = remote || options.length >= SEARCHABLE_MIN_OPTIONS;

  const allItems = useMemo<Item<V>[]>(
    () => [...(allLabel ? [{ value: undefined, label: allLabel }] : []), ...options],
    [options, allLabel],
  );
  const items = useMemo(() => {
    const q = foldText(query);
    return q && !remote ? searchOptions(allItems, q) : allItems;
  }, [allItems, query, remote]);

  const selected = options.find((o) => o.value === value);
  const shown = selected?.label ?? (value === undefined ? allLabel : undefined);
  const optionId = (index: number) => `${listId}-${index}`;

  function changeOpen(next: boolean) {
    setOpen(next);
    if (next) {
      setQuery('');
      onSearch?.('');
      // Mở ra đánh dấu sẵn lựa chọn hiện tại.
      setActive(
        Math.max(
          0,
          allItems.findIndex((i) => i.value === value),
        ),
      );
    }
  }

  function pick(item: Item<V> | undefined) {
    if (!item) return;
    onChange(item.value);
    setOpen(false);
  }

  function moveTo(index: number) {
    const next = Math.min(Math.max(index, 0), items.length - 1);
    setActive(next);
    listRef.current?.querySelector(`#${CSS.escape(optionId(next))}`)?.scrollIntoView({ block: 'nearest' });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') moveTo(active + 1);
    else if (e.key === 'ArrowUp') moveTo(active - 1);
    else if (e.key === 'Home') moveTo(0);
    else if (e.key === 'End') moveTo(items.length - 1);
    else if (e.key === 'Enter') pick(items[active]);
    else return;
    e.preventDefault();
  }

  const listProps = {
    role: 'combobox' as const,
    'aria-expanded': true,
    'aria-controls': listId,
    'aria-activedescendant': items[active] ? optionId(active) : undefined,
    onKeyDown,
  };

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild disabled={disabled}>
        {trigger ?? (
          <button
            type="button"
            id={id}
            aria-haspopup="listbox"
            aria-describedby={describedBy}
            data-placeholder={shown === undefined ? '' : undefined}
            className={cn(
              'border-input focus-visible:border-ring focus-visible:ring-ring/50 data-placeholder:text-muted-foreground dark:bg-input/30 dark:hover:bg-input/50 flex h-8 max-md:h-10 items-center justify-between gap-1.5 rounded-lg border bg-transparent py-2 pr-2 pl-2.5 text-left text-base md:text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50',
              invalid && 'border-destructive ring-destructive/20 ring-3',
              className,
            )}
          >
            <span className="min-w-0 truncate" title={shown ?? placeholder}>
              {shown ?? placeholder ?? ''}
            </span>
            <ChevronDownIcon
              className="text-muted-foreground pointer-events-none size-4 shrink-0"
              aria-hidden
            />
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent
        className="w-(--radix-popover-trigger-width) min-w-56 p-0"
        onOpenAutoFocus={(e) => {
          // Không có ô tìm → đưa focus vào danh sách để dùng phím mũi tên ngay.
          if (!searchable) {
            e.preventDefault();
            listRef.current?.focus();
          }
        }}
      >
        {searchable && (
          <div className="flex items-center gap-2 border-b px-2.5">
            <SearchIcon className="text-muted-foreground size-4 shrink-0" aria-hidden />
            <input
              {...listProps}
              aria-autocomplete="list"
              aria-label={t('searchLabel')}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                onSearch?.(e.target.value);
                setActive(0);
              }}
              placeholder={searchPlaceholder ?? t('search')}
              className="placeholder:text-muted-foreground h-9 w-full bg-transparent text-sm outline-none"
            />
          </div>
        )}
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={searchable ? -1 : 0}
          {...(searchable ? {} : { onKeyDown, 'aria-activedescendant': listProps['aria-activedescendant'] })}
          className="max-h-72 overflow-y-auto p-1 outline-none"
        >
          {items.length === 0 ? (
            <p className="text-muted-foreground px-2 py-6 text-center text-sm">
              {t(loading ? 'searching' : 'none')}
            </p>
          ) : (
            items.map((item, index) => (
              <OptionRow
                key={item.value ?? '__all__'}
                id={optionId(index)}
                option={item}
                selected={item.value === value}
                active={index === active}
                onActive={() => setActive(index)}
                onPick={() => pick(item)}
              />
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

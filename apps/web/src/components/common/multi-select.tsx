'use client';

import { foldText } from '@cafe/shared';
import { CheckIcon, ChevronDownIcon, SearchIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, useId, useMemo, useRef, useState } from 'react';
import { type Option, OptionDetail, searchOptions } from '@/components/common/option-select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export interface OptionGroup<V extends string = string> {
  /** Bỏ trống khi danh sách không chia nhóm. */
  label?: string;
  options: Option<V>[];
}

/**
 * Chọn nhiều mục trong danh sách dài: tìm không cần dấu, danh sách không đóng sau mỗi lần chọn, mục đã chọn hiện bên dưới
 * và bỏ được từng mục. Danh sách ngắn hiện hết được thì dùng `ToggleChipGroup`.
 */
export function MultiSelect<V extends string>({
  id,
  label,
  groups,
  value,
  onChange,
  max,
  placeholder,
  searchPlaceholder,
  invalid,
  'aria-describedby': describedBy,
}: {
  id?: string;
  label: string;
  groups: OptionGroup<V>[];
  value: readonly V[];
  onChange: (value: V[]) => void;
  max: number;
  placeholder: string;
  searchPlaceholder?: string;
  invalid?: boolean;
  'aria-describedby'?: string;
}) {
  const t = useTranslations('common.pick');
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const full = value.length >= max;

  const shown = useMemo(() => {
    const q = foldText(query);
    if (!q) return groups;
    // Tên nhóm khớp thì giữ cả nhóm.
    return groups
      .map((g) =>
        g.label && foldText(g.label).includes(q) ? g : { ...g, options: searchOptions(g.options, q) },
      )
      .filter((g) => g.options.length > 0);
  }, [groups, query]);
  const flat = shown.flatMap((g) => g.options);
  const chosen = groups.flatMap((g) => g.options).filter((o) => value.includes(o.value));
  const optionId = (v: string) => `${listId}-${v}`;

  function toggle(option: Option<V> | undefined) {
    if (!option) return;
    if (value.includes(option.value)) onChange(value.filter((v) => v !== option.value));
    else if (!full) onChange([...value, option.value]);
  }

  function moveTo(index: number) {
    const next = Math.min(Math.max(index, 0), flat.length - 1);
    setActive(next);
    const target = flat[next];
    if (target)
      listRef.current
        ?.querySelector(`#${CSS.escape(optionId(target.value))}`)
        ?.scrollIntoView({ block: 'nearest' });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') moveTo(active + 1);
    else if (e.key === 'ArrowUp') moveTo(active - 1);
    else if (e.key === 'Enter') toggle(flat[active]);
    else return;
    e.preventDefault();
  }

  return (
    <div className="space-y-2">
      <Popover
        onOpenChange={(open) => {
          if (!open) return;
          setQuery('');
          setActive(0);
        }}
      >
        <PopoverTrigger asChild>
          <button
            ref={triggerRef}
            type="button"
            id={id}
            aria-haspopup="listbox"
            aria-describedby={describedBy}
            className={cn(
              'border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50 flex h-8 w-full items-center justify-between gap-1.5 rounded-lg border bg-transparent py-2 pr-2 pl-2.5 text-left text-base outline-none focus-visible:ring-3 max-md:h-10 md:text-sm',
              invalid && 'border-destructive ring-destructive/20 ring-3',
            )}
          >
            <span className={cn('min-w-0 truncate', chosen.length === 0 && 'text-muted-foreground')}>
              {chosen.length > 0 ? t('chosen', { count: chosen.length }) : placeholder}
            </span>
            <ChevronDownIcon className="text-muted-foreground size-4 shrink-0" aria-hidden />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0">
          <div className="flex items-center gap-2 border-b px-2.5">
            <SearchIcon className="text-muted-foreground size-4 shrink-0" aria-hidden />
            <input
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={flat[active] ? optionId(flat[active].value) : undefined}
              aria-label={t('searchLabel')}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder={searchPlaceholder ?? t('search')}
              className="placeholder:text-muted-foreground h-9 w-full bg-transparent text-base outline-none md:text-sm"
            />
          </div>
          {full && (
            <p role="status" className="text-muted-foreground border-b px-3 py-2 text-xs">
              {t('full', { max })}
            </p>
          )}
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-multiselectable
            aria-label={label}
            className="max-h-72 overflow-y-auto overscroll-contain p-1"
          >
            {flat.length === 0 && (
              <p className="text-muted-foreground px-2 py-6 text-center text-sm">{t('none')}</p>
            )}
            {shown.map((group, index) => (
              <div key={group.label ?? index} role="group" aria-label={group.label}>
                {group.label && (
                  <p className="text-muted-foreground px-2 pt-2.5 pb-1 text-xs font-medium" aria-hidden>
                    {group.label}
                  </p>
                )}
                {group.options.map((option) => {
                  const on = value.includes(option.value);
                  const at = flat.indexOf(option);
                  return (
                    <div
                      key={option.value}
                      id={optionId(option.value)}
                      role="option"
                      aria-selected={on}
                      aria-disabled={full && !on}
                      onMouseMove={() => setActive(at)}
                      onClick={() => toggle(option)}
                      className={cn(
                        'flex cursor-default items-start gap-2 rounded-md px-2 py-1.5 text-sm select-none max-md:py-2.5',
                        at === active && 'bg-accent text-accent-foreground',
                        full && !on && 'opacity-50',
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'border-input mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border',
                          on && 'border-primary bg-primary text-primary-foreground',
                        )}
                      >
                        {on && <CheckIcon className="size-3" />}
                      </span>
                      <span className="min-w-0">
                        {option.label}
                        <OptionDetail>{option.detail}</OptionDetail>
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>
      {chosen.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={t('chosenList', { label })}>
          {chosen.map((option) => (
            <li key={option.value}>
              <span className="bg-muted inline-flex min-h-7 items-center gap-1 rounded-full py-0.5 pr-1 pl-3 text-sm">
                {option.label}
                <button
                  type="button"
                  aria-label={t('remove', { name: option.label })}
                  onClick={() => {
                    toggle(option);
                    triggerRef.current?.focus();
                  }}
                  className="text-muted-foreground hover:bg-background hover:text-foreground focus-visible:ring-ring/50 relative flex size-5 shrink-0 items-center justify-center rounded-full outline-none after:absolute after:-inset-2 focus-visible:ring-3"
                >
                  <XIcon className="size-3.5" aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

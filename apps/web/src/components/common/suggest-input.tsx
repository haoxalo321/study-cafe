'use client';

import { foldText } from '@cafe/shared';
import { ChevronDownIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, useId, useRef, useState } from 'react';
import { type Option, OptionRow, searchOptions } from '@/components/common/option-select';
import { Input } from '@/components/ui/input';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

const NONE = -1;

/** Gợi ý trùng tên với chữ đã nhập, không phân biệt dấu và hoa thường. */
function matchOf<V extends string>(options: Option<V>[], text: string): Option<V> | undefined {
  const name = text.trim();
  if (!name) return undefined;
  return options.find((o) => o.label === name) ?? options.find((o) => foldText(o.label) === foldText(name));
}

/**
 * Ô nhập có gợi ý: gõ thẳng vào ô, chọn trong danh sách bên dưới hoặc giữ nguyên chữ đã gõ. Chỉ được chọn trong danh sách
 * thì dùng `OptionSelect`. Không có gợi ý nào thì là ô nhập thường.
 * `onChange` nhận chữ trong ô và gợi ý trùng tên (nếu có). Mẫu ARIA: editable combobox, danh sách không tự chọn dòng đầu.
 */
export function SuggestInput<V extends string>({
  id,
  value,
  onChange,
  options,
  placeholder,
  invalid,
  'aria-describedby': describedBy,
}: {
  id?: string;
  value: string;
  onChange: (text: string, option: Option<V> | undefined) => void;
  options: Option<V>[];
  placeholder?: string;
  invalid?: boolean;
  'aria-describedby'?: string;
}) {
  const t = useTranslations('common.pick');
  const listId = useId();
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // Mở ra thì hiện đủ gợi ý; chỉ lọc khi người dùng bắt đầu gõ.
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(NONE);

  const match = matchOf(options, value);
  const query = typed ? foldText(value.trim()) : '';
  const items = query ? searchOptions(options, query) : options;
  const shown = open && options.length > 0;
  const listed = shown && items.length > 0;
  const optionId = (index: number) => `${listId}-${index}`;

  function show() {
    setTyped(false);
    setActive(NONE);
    setOpen(true);
  }

  function pick(option: Option<V>) {
    onChange(option.label, option);
    setOpen(false);
  }

  function moveTo(index: number) {
    const next = Math.min(Math.max(index, 0), items.length - 1);
    setActive(next);
    listRef.current?.querySelector(`#${CSS.escape(optionId(next))}`)?.scrollIntoView({ block: 'nearest' });
  }

  function onKeyDown(e: KeyboardEvent) {
    // Phím Enter của bộ gõ dùng để chốt chữ, không phải để chọn.
    if (e.nativeEvent.isComposing || options.length === 0) return;
    if (e.key === 'ArrowDown') {
      if (shown) moveTo(active + 1);
      else show();
    } else if (e.key === 'ArrowUp' && shown) moveTo(active - 1);
    else if (e.key === 'Enter' && shown) {
      const option = items[active];
      if (option) pick(option);
      else setOpen(false);
    } else return;
    e.preventDefault();
  }

  function leave() {
    setOpen(false);
    // Gõ "dai hoc kinh te" trùng một gợi ý thì ghi lại đúng tên của gợi ý đó.
    if (match && match.label !== value) onChange(match.label, match);
  }

  return (
    <Popover open={shown} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div ref={anchorRef} className="relative">
          <Input
            ref={inputRef}
            id={id}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={listed}
            aria-controls={listed ? listId : undefined}
            aria-activedescendant={listed && items[active] ? optionId(active) : undefined}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            autoComplete="off"
            value={value}
            placeholder={placeholder}
            onChange={(e) => {
              setTyped(true);
              setActive(NONE);
              setOpen(true);
              onChange(e.target.value, matchOf(options, e.target.value));
            }}
            onClick={() => !shown && show()}
            onKeyDown={onKeyDown}
            onBlur={leave}
            className={cn(options.length > 0 && 'pr-9')}
          />
          {options.length > 0 && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={t('suggestions')}
              // Giữ con trỏ trong ô nhập.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                inputRef.current?.focus();
                if (shown) setOpen(false);
                else show();
              }}
              className="text-muted-foreground absolute inset-y-0 right-0 grid w-9 place-items-center"
            >
              <ChevronDownIcon className="size-4" aria-hidden />
            </button>
          )}
        </div>
      </PopoverAnchor>
      <PopoverContent
        role="presentation"
        className="w-(--radix-popover-trigger-width) min-w-56 p-0"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
        onInteractOutside={(e) => {
          if (e.target instanceof Node && anchorRef.current?.contains(e.target)) e.preventDefault();
        }}
        onMouseDown={(e) => e.preventDefault()}
      >
        {listed ? (
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={t('suggestions')}
            className="max-h-72 overflow-y-auto overscroll-contain p-1"
          >
            {items.map((option, index) => (
              <OptionRow
                key={option.value}
                id={optionId(index)}
                option={option}
                selected={option === match}
                active={index === active}
                onActive={() => setActive(index)}
                onPick={() => pick(option)}
              />
            ))}
          </div>
        ) : (
          <p role="status" className="text-muted-foreground px-3 py-2.5 text-sm">
            {t('notSuggested')}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}

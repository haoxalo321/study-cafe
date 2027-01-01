'use client';

import { DEBOUNCE_MS } from '@/lib/hooks/use-debounced';
import { Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/** Ô tìm kiếm: chỉ báo thay đổi sau khi người dùng ngừng gõ (không gọi API mỗi phím). */
export function SearchInput({
  value,
  onChange,
  placeholder,
  className = 'w-64 max-sm:w-full',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const t = useTranslations('common.list');
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(value);

  // `value` đổi từ ngoài (nhấn "Xóa bộ lọc", trang được giữ lại rồi mở ra với địa chỉ khác) → ô tìm theo.
  const [seen, setSeen] = useState(value);
  const [sent, setSent] = useState(value);
  if (seen !== value) {
    setSeen(value);
    if (value !== sent) {
      setDraft(value);
      setSent(value);
    }
  }

  const send = useCallback(() => {
    setSent(draft);
    onChange(draft);
  }, [draft, onChange]);

  useEffect(() => {
    if (draft === sent) return;
    const timer = setTimeout(send, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft, sent, send]);

  return (
    <span className={cn('relative inline-block', className)}>
      <Search
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
        aria-hidden
      />
      <Input
        ref={inputRef}
        className={cn(
          'pl-8 text-ellipsis max-md:h-10 [&::-webkit-search-cancel-button]:hidden',
          draft && 'pr-8 max-md:pr-10',
        )}
        type="search"
        value={draft}
        placeholder={placeholder ?? t('search')}
        onChange={(e) => setDraft(e.target.value)}
        // Rời ô là gửi ngay: gửi trễ sẽ đổi địa chỉ đúng lúc trang vừa nhấn đang mở, làm mất lần chuyển trang đó.
        onBlur={() => draft !== sent && send()}
      />
      {draft && (
        <button
          type="button"
          aria-label={t('clearSearch')}
          // Giữ con trỏ trong ô: rời ô sẽ gửi từ khóa cũ ngay trước khi xóa.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setDraft('');
            setSent('');
            onChange('');
            inputRef.current?.focus();
          }}
          className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/50 absolute top-1/2 right-1 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md outline-none focus-visible:ring-3 max-md:size-8"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      )}
    </span>
  );
}

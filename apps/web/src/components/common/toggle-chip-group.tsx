'use client';

import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { Option } from '@/components/common/option-select';
import { OptionalMark } from '@/components/common/optional-mark';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { cn } from '@/lib/utils';

/**
 * Chọn nhiều bằng nút bật/tắt dạng chip — cho danh sách ngắn hiện hết (chuyên ngành phù hợp của vị trí, cam kết của
 * thỏa thuận), không cần ô chọn thả xuống.
 */
export function ToggleChipGroup<V extends string>({
  label,
  optional,
  options,
  value,
  onChange,
  description,
  error,
  loading,
}: {
  label: string;
  optional?: boolean;
  options: Option<V>[];
  value: readonly V[];
  onChange: (value: V[]) => void;
  description?: ReactNode;
  error?: string;
  loading?: boolean;
}) {
  const t = useTranslations('common');
  return (
    <Field data-invalid={!!error}>
      <FieldLabel>
        <span>
          {label}
          {optional && <OptionalMark />}
        </span>
      </FieldLabel>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {loading && <span className="text-muted-foreground text-sm">{t('loading')}</span>}
        {options.map((o) => {
          const on = value.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
              className={cn(
                'inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors',
                on ? 'border-primary bg-primary/10 text-primary' : 'hover:bg-muted text-muted-foreground',
              )}
            >
              {on && <Check className="size-3.5" aria-hidden />}
              {o.label}
            </button>
          );
        })}
      </div>
      {description && <FieldDescription>{description}</FieldDescription>}
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}

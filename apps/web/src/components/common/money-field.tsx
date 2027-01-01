'use client';

import type { ChangeEvent, ReactNode } from 'react';
import { Controller, type FieldValues, type Path, type UseFormReturn } from 'react-hook-form';
import { FormFieldShell, invalidProps } from '@/components/common/form-field';
import { Input } from '@/components/ui/input';
import { useFormat } from '@/lib/i18n/use-format';

/** Dài hơn giới hạn giá một chữ số, để câu "Giá tối đa…" vẫn hiện khi gõ quá. */
const DIGITS_MAX = 9;
const digitsOf = (text: string) => text.replace(/\D/g, '');

/** Vị trí con trỏ sao cho bên phải còn đúng `right` chữ số, đứng trước dấu ngăn để phím xóa luôn xóa một chữ số. */
function caretFor(text: string, right: number): number {
  let at = text.length;
  for (let left = right; at > 0 && left > 0; at--) if (/\d/.test(text[at - 1]!)) left--;
  while (at > 0 && /\D/.test(text[at - 1]!)) at--;
  return at;
}

/** Ô tiền đồng: tự thêm dấu ngăn hàng nghìn khi gõ. Form giữ chuỗi chữ số, `toAmount` đổi sang số khi gửi. */
export function MoneyField<T extends FieldValues>({
  form,
  name,
  label,
  hint,
}: {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: string;
  hint?: ReactNode;
}) {
  const { formatInteger } = useFormat();
  const show = (digits: string) => (digits ? formatInteger(Number(digits)) : '');

  return (
    <FormFieldShell form={form} name={name} label={label} hint={hint}>
      {(id) => (
        <Controller
          control={form.control}
          name={name}
          render={({ field: { value, onChange, ...field } }) => (
            <div className="relative">
              <Input
                id={id}
                inputMode="numeric"
                autoComplete="off"
                className="pr-8 tabular-nums"
                {...invalidProps(form, name, id)}
                {...field}
                value={show(value as string)}
                onChange={(event: ChangeEvent<HTMLInputElement>) => {
                  const input = event.target;
                  const right = digitsOf(
                    input.value.slice(input.selectionStart ?? input.value.length),
                  ).length;
                  const digits = digitsOf(input.value).slice(0, DIGITS_MAX);
                  // Viết chữ và đặt con trỏ ngay trong lần gõ này. Để sang khung hình sau thì phím kế tiếp bị sai chỗ.
                  input.value = show(digits);
                  const at = caretFor(input.value, right);
                  input.setSelectionRange(at, at);
                  onChange(digits);
                }}
              />
              <span
                aria-hidden
                className="text-muted-foreground pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm"
              >
                ₫
              </span>
            </div>
          )}
        />
      )}
    </FormFieldShell>
  );
}

/** Ô trống → null để báo "Vui lòng nhập", không phải giá 0. */
export const toAmount = (digits: string): number | null => (digits === '' ? null : Number(digits));

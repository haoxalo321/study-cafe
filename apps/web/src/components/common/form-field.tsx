'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';
import { Controller, type FieldValues, get, type Path, type UseFormReturn } from 'react-hook-form';
import { HelpTip } from '@/components/common/help-tip';
import { type Option, OptionSelect } from '@/components/common/option-select';
import { OptionalMark } from '@/components/common/optional-mark';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface BaseProps<T extends FieldValues> {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: string;
  /** Ô không bắt buộc: thêm chữ nhạt sau nhãn. Không ghi "(không bắt buộc)" trong `label`. */
  optional?: boolean;
  /** Mặc định sinh riêng cho từng ô: Next giữ trang cũ (ẩn) trong DOM, hai form cùng tên field sẽ trùng id. */
  id?: string;
  /** Giải thích thêm, ẩn sau icon "?" cạnh nhãn. Điều kiện bắt buộc của ô thì dùng `FieldDescription`. */
  help?: ReactNode;
  /** Dòng nhắc dưới ô, thay đổi theo nội dung đang gõ. */
  hint?: ReactNode;
}

/** Gắn ô nhập với câu lỗi bên dưới: ô đổi viền đỏ, trình đọc màn hình đọc được lỗi. */
export function invalidProps<T extends FieldValues>(form: UseFormReturn<T>, name: Path<T>, id: string) {
  return get(form.formState.errors, name)
    ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` }
    : undefined;
}

/**
 * Icon "?" nhìn thấy cạnh nhãn nhưng đứng sau ô nhập trong trang: phím Tab đi từ ô này sang ô kia, không phải qua icon trước.
 */
const HELP_GRID =
  'grid grid-cols-[auto_minmax(0,1fr)] gap-x-1.5 *:col-span-full *:data-[slot=field-label]:col-span-1';

/** Nhãn + nội dung + lỗi của 1 field (dùng cho ô tùy biến như Select): gắn `fieldId` vào ô nhập. `name` lồng (`a.b`) lấy đúng lỗi lồng. */
export function FormFieldShell<T extends FieldValues>({
  form,
  name,
  label,
  optional,
  id: ownId,
  help,
  hint,
  children,
}: BaseProps<T> & { children: (fieldId: string) => ReactNode }) {
  const t = useTranslations('common');
  const generatedId = useId();
  const id = ownId ?? generatedId;
  const error = get(form.formState.errors, name) as { message?: string } | undefined;
  return (
    <Field data-field={name} data-invalid={!!error} className={help ? HELP_GRID : undefined}>
      <FieldLabel htmlFor={id}>
        <span>
          {label}
          {optional && <OptionalMark />}
        </span>
      </FieldLabel>
      {children(id)}
      {hint && !error && <FieldDescription role="status">{hint}</FieldDescription>}
      <FieldError id={`${id}-error`} errors={[error]} />
      {help && (
        <span className="col-start-2! row-start-1 flex">
          <HelpTip label={t('explain', { subject: label })}>{help}</HelpTip>
        </span>
      )}
    </Field>
  );
}

/** Ô nhập text/ngày/email gắn react-hook-form. */
export function TextField<T extends FieldValues>({
  form,
  name,
  label,
  optional,
  id,
  help,
  hint,
  type = 'text',
  placeholder,
  multiline,
  autoComplete,
}: BaseProps<T> & {
  type?: 'text' | 'email' | 'date' | 'url' | 'tel' | 'password';
  autoComplete?: string;
  placeholder?: string;
  multiline?: boolean;
}) {
  return (
    <FormFieldShell form={form} name={name} label={label} optional={optional} id={id} help={help} hint={hint}>
      {(fieldId) => {
        const field = {
          id: fieldId,
          placeholder,
          ...invalidProps(form, name, fieldId),
          ...form.register(name),
        };
        return multiline ? (
          <Textarea {...field} />
        ) : (
          <Input type={type} autoComplete={autoComplete} {...field} />
        );
      }}
    </FormFieldShell>
  );
}

/** Ô chọn (OptionSelect) gắn react-hook-form; `allLabel` → có lựa chọn "trống" (giá trị `''`). */
export function SelectField<T extends FieldValues, V extends string = string>({
  form,
  name,
  label,
  optional,
  id,
  help,
  options,
  allLabel,
  placeholder,
  searchPlaceholder,
  disabled,
  onValueChange,
}: BaseProps<T> & {
  options: Option<V>[];
  allLabel?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  /** Người dùng vừa chọn giá trị khác, vd để xóa ô phụ thuộc. */
  onValueChange?: () => void;
}) {
  return (
    <FormFieldShell form={form} name={name} label={label} optional={optional} id={id} help={help}>
      {(fieldId) => (
        <Controller
          control={form.control}
          name={name}
          render={({ field }) => (
            <OptionSelect
              id={fieldId}
              className="w-full"
              value={(field.value as V | undefined) || undefined}
              onChange={(v) => {
                field.onChange(v ?? (allLabel ? '' : undefined));
                onValueChange?.();
              }}
              disabled={disabled}
              options={options}
              allLabel={allLabel}
              placeholder={placeholder}
              searchPlaceholder={searchPlaceholder}
              invalid={!!invalidProps(form, name, fieldId)}
              aria-describedby={invalidProps(form, name, fieldId)?.['aria-describedby']}
            />
          )}
        />
      )}
    </FormFieldShell>
  );
}

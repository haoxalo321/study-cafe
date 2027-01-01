'use client';

import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { FormFieldShell, invalidProps } from '@/components/common/form-field';
import { PasswordInput } from './password-input';

/** Ô mật khẩu gắn react-hook-form. */
export function PasswordField<T extends FieldValues>({
  form,
  name,
  label,
  autoComplete,
  placeholder,
}: {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: string;
  autoComplete: 'current-password' | 'new-password';
  placeholder?: string;
}) {
  return (
    <FormFieldShell form={form} name={name} label={label}>
      {(id) => (
        <PasswordInput
          id={id}
          autoComplete={autoComplete}
          placeholder={placeholder}
          {...invalidProps(form, name, id)}
          {...form.register(name)}
        />
      )}
    </FormFieldShell>
  );
}

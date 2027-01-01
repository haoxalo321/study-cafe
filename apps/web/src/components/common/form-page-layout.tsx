'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { StaleFormNotice } from '@/components/common/stale-version-notice';
import { Button } from '@/components/ui/button';
import { useBeforeUnload } from '@/lib/hooks/use-before-unload';
import { useResetAfterLeave } from '@/lib/hooks/use-reset-after-leave';

/** Form chiếm cả trang: các khối xếp dọc, nút ở cuối. */
export function FormPageLayout<T extends FieldValues>({
  form,
  onSubmit,
  submitLabel,
  cancelHref,
  onReloaded,
  children,
}: {
  form: UseFormReturn<T>;
  onSubmit: (values: T) => Promise<void>;
  submitLabel: string;
  /** Không có → form nằm ngay trên trang của nó, không có chỗ để quay về. */
  cancelHref?: string;
  onReloaded?: () => void;
  children: ReactNode;
}) {
  const t = useTranslations('common');
  const { isDirty, isSubmitting, isSubmitSuccessful } = form.formState;
  useBeforeUnload(isDirty && !isSubmitting && !isSubmitSuccessful);
  useResetAfterLeave(form, { always: true });
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="max-w-3xl space-y-6">
      {children}
      <StaleFormNotice form={form} onReloaded={onReloaded} />
      <div className="flex flex-wrap justify-end gap-2 max-sm:*:h-10 max-sm:*:flex-1">
        {cancelHref && (
          <Button asChild variant="outline">
            <Link href={cancelHref}>{t('cancel')}</Link>
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t('saving') : submitLabel}
        </Button>
      </div>
    </form>
  );
}

'use client';

import type { EmailLogItem, EmailResendResult } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useToastMutation } from '@/lib/hooks/use-toast-mutation';
import { emailLogApi, emailLogKeys } from '../api/email-log.api';

/** Gửi một email mới cùng loại (spec 05 BR-2). */
export function ResendEmailButton({ item: { id, recipient } }: { item: EmailLogItem }) {
  const t = useTranslations('email-log');
  const resend = useToastMutation<void, EmailResendResult>({
    mutationFn: () => emailLogApi.resend(id),
    invalidate: [emailLogKeys.all],
    onSuccess: ({ sent }) =>
      sent ? toast.success(t('resent', { email: recipient.email })) : toast.error(t('resendFailed')),
  });
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={resend.isPending}
      aria-label={t('resendTo', { name: recipient.fullName })}
      onClick={() => resend.mutate()}
    >
      {t(resend.isPending ? 'resending' : 'resend')}
    </Button>
  );
}

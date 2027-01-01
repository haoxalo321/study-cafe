import { AccountStatus, EmailStatusFilter } from '@cafe/shared';
import { MailWarning, UserPlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SectionCard } from '@/components/common/detail';
import { LoadError } from '@/components/common/load-error';
import { Tone } from '@/components/common/status-badge';
import { TodoRow } from '@/components/common/todo-row';
import { ROUTES } from '@/config/routes';
import { useReviewTasks } from '../hooks/use-review-tasks';

/** Cần kiểm tra: chỉ hiển thị khi có việc, và chỉ với người có quyền xem các danh sách này. */
export function ReviewTasks() {
  const t = useTranslations('home.review');
  const { emails, accounts, failed } = useReviewTasks();
  if (emails + accounts === 0 && !failed) return null;

  return (
    <SectionCard title={t('title')} help={t('audience')} flush>
      <ul className="divide-y">
        {emails > 0 && (
          <TodoRow
            icon={MailWarning}
            tone={Tone.DANGER}
            label={t('emails')}
            count={emails}
            href={`${ROUTES.EMAIL_LOG}?status=${EmailStatusFilter.NEEDS_RESEND}`}
          />
        )}
        {accounts > 0 && (
          <TodoRow
            icon={UserPlus}
            label={t('accounts')}
            count={accounts}
            href={`${ROUTES.ACCOUNTS}?status=${AccountStatus.INVITED}`}
          />
        )}
      </ul>
      {failed && (
        <div className="px-5 py-4">
          <LoadError error={failed.error} onRetry={() => void failed.refetch()} />
        </div>
      )}
    </SectionCard>
  );
}

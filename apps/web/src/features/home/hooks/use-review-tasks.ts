import { AccountStatus, EmailStatusFilter, Permission } from '@cafe/shared';
import { useQuery } from '@tanstack/react-query';
import { accountKeys, accountsApi } from '@/features/accounts';
import { emailLogApi, emailLogKeys } from '@/features/email-log';
import { COUNT_ONLY_QUERY } from '@/lib/api/list-query';
import { usePermission } from '@/lib/auth/current-user-context';

const FAILED_EMAILS = { ...COUNT_ONLY_QUERY, status: EmailStatusFilter.NEEDS_RESEND };
const NEW_ACCOUNTS = { ...COUNT_ONLY_QUERY, status: AccountStatus.INVITED };

/** Việc quản trị còn dở (spec 10 BR-9), đếm bằng đúng danh sách sẽ mở ra. Thiếu quyền thì không gọi API. */
export function useReviewTasks() {
  const emails = useQuery({
    queryKey: emailLogKeys.list(FAILED_EMAILS),
    queryFn: () => emailLogApi.list(FAILED_EMAILS),
    enabled: usePermission(Permission.LOG_VIEW),
  });
  const accounts = useQuery({
    queryKey: accountKeys.list(NEW_ACCOUNTS),
    queryFn: () => accountsApi.list(NEW_ACCOUNTS),
    enabled: usePermission(Permission.ACCOUNT_VIEW),
  });
  return {
    emails: emails.data?.meta.total ?? 0,
    accounts: accounts.data?.meta.total ?? 0,
    failed: [emails, accounts].find(({ data, error }) => !data && error),
  };
}

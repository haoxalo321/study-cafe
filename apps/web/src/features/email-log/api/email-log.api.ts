import {
  API_ROUTES,
  apiUrl,
  type EmailKind,
  type EmailLogItem,
  type EmailResendResult,
  type EmailStatusFilter,
} from '@cafe/shared';
import { apiRequest, apiRequestPage, withQuery } from '@/lib/api/http-client';
import type { ListQueryParams } from '@/lib/hooks/use-list-params';

export interface EmailLogFilters {
  kind?: EmailKind;
  status?: EmailStatusFilter;
  from?: string;
  to?: string;
}
type EmailLogParams = ListQueryParams & EmailLogFilters;

export const emailLogKeys = {
  all: ['email-log'] as const,
  list: (params: EmailLogParams) => [...emailLogKeys.all, 'list', params] as const,
};

export const emailLogApi = {
  list: (params: EmailLogParams) =>
    apiRequestPage<EmailLogItem>(withQuery(apiUrl(API_ROUTES.EMAIL_LOGS), params)),
  resend: (id: string) =>
    apiRequest<EmailResendResult>(apiUrl(API_ROUTES.EMAIL_LOG_RESEND, { id }), { method: 'POST' }),
};

import { API_ROUTES, apiUrl, type SecurityEventType, type SecurityLogItem } from '@cafe/shared';
import { apiRequestPage, withQuery } from '@/lib/api/http-client';
import type { ListQueryParams } from '@/lib/hooks/use-list-params';

export interface SecurityLogFilters {
  type?: SecurityEventType;
  from?: string;
  to?: string;
}
type SecurityLogParams = ListQueryParams & SecurityLogFilters;

export const securityLogKeys = {
  list: (params: SecurityLogParams) => ['security-log', 'list', params] as const,
};

export const securityLogApi = {
  list: (params: SecurityLogParams) =>
    apiRequestPage<SecurityLogItem>(withQuery(apiUrl(API_ROUTES.SECURITY_LOGS), params)),
};

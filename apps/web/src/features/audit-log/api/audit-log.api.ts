import {
  API_ROUTES,
  apiUrl,
  type AuditAction,
  type AuditActorKind,
  type AuditEntity,
  type AuditLogItem,
} from '@cafe/shared';
import { apiRequest, apiRequestPage, withQuery } from '@/lib/api/http-client';
import type { ListQueryParams } from '@/lib/hooks/use-list-params';

export interface AuditLogFilters {
  entity?: AuditEntity;
  action?: AuditAction;
  actor?: AuditActorKind;
  recordId?: string;
  from?: string;
  to?: string;
}
type AuditLogParams = ListQueryParams & AuditLogFilters;

export const auditLogKeys = {
  list: (params: AuditLogParams) => ['audit-log', 'list', params] as const,
  detail: (id: string) => ['audit-log', 'detail', id] as const,
};

export const auditLogApi = {
  list: (params: AuditLogParams) =>
    apiRequestPage<AuditLogItem>(withQuery(apiUrl(API_ROUTES.AUDIT_LOGS), params)),
  detail: (id: string) => apiRequest<AuditLogItem>(apiUrl(API_ROUTES.AUDIT_LOG, { id })),
};

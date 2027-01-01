import {
  type AccountCounts,
  type AccountListItem,
  type AccountStatus,
  API_ROUTES,
  apiUrl,
  type CountAccountsQuery,
  type CreateAccountInput,
  type InvitationResult,
  type Role,
  type UpdateAccountInput,
} from '@cafe/shared';
import { apiRequest, apiRequestPage, withQuery } from '@/lib/api/http-client';
import type { ListQueryParams } from '@/lib/hooks/use-list-params';

export interface AccountListParams extends ListQueryParams {
  role?: Role;
  status?: AccountStatus;
}

/** `accountKeys.all` làm mới danh sách và số đếm. */
export const accountKeys = {
  all: ['accounts'] as const,
  list: (params: AccountListParams) => [...accountKeys.all, 'list', params] as const,
  counts: (params: CountAccountsQuery) => [...accountKeys.all, 'counts', params] as const,
};

export const accountsApi = {
  list: (params: AccountListParams) =>
    apiRequestPage<AccountListItem>(withQuery(apiUrl(API_ROUTES.ACCOUNTS), params)),
  counts: (params: CountAccountsQuery) =>
    apiRequest<AccountCounts>(withQuery(apiUrl(API_ROUTES.ACCOUNT_COUNTS), params)),
  create: (input: CreateAccountInput) =>
    apiRequest<InvitationResult>(apiUrl(API_ROUTES.ACCOUNTS), { method: 'POST', body: input }),
  update: (id: string, input: UpdateAccountInput, version: string) =>
    apiRequest<void>(apiUrl(API_ROUTES.ACCOUNT, { id }), { method: 'PATCH', body: input, version }),
  lock: (id: string) => apiRequest<void>(apiUrl(API_ROUTES.ACCOUNT_LOCK, { id }), { method: 'POST' }),
  unlock: (id: string) => apiRequest<void>(apiUrl(API_ROUTES.ACCOUNT_UNLOCK, { id }), { method: 'POST' }),
  resendInvitation: (id: string) =>
    apiRequest<InvitationResult>(apiUrl(API_ROUTES.ACCOUNT_RESEND_INVITATION, { id }), { method: 'POST' }),
};

'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { accountKeys, type AccountListParams, accountsApi } from '../api/accounts.api';

export function useAccounts(params: AccountListParams) {
  return useQuery({
    queryKey: accountKeys.list(params),
    queryFn: () => accountsApi.list(params),
    placeholderData: keepPreviousData,
  });
}

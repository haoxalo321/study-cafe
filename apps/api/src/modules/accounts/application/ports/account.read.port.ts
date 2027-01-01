import type { AccountCounts, AccountListItem, CountAccountsQuery, ListAccountsQuery } from '@cafe/shared';
import type { Paginated } from '../../../../common/pagination/paginated.js';

export const ACCOUNT_READ = Symbol('ACCOUNT_READ');

export type AccountRow = Omit<AccountListItem, 'invitationSent'>;

export interface AccountReadPort {
  list(query: ListAccountsQuery): Promise<Paginated<AccountRow>>;
  counts(query: CountAccountsQuery): Promise<AccountCounts>;
}

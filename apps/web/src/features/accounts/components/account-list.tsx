'use client';

import { ACCOUNT_STATUSES, AccountSortField, type AccountStatus, type Role } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import {
  CARD_ACTION_ROW_CLASS,
  CARD_CELL_WIDE,
  CARD_TABLE_CLASS,
  CardCellLabel,
} from '@/components/common/link-row';
import { ListCard } from '@/components/common/list-card';
import { selectFilter } from '@/components/common/list-filters';
import { ListToolbar } from '@/components/common/list-toolbar';
import { PageHeader } from '@/components/common/page-header';
import { PaginationBar } from '@/components/common/pagination-bar';
import { PersonCell } from '@/components/common/person-cell';
import { RowActions, RowActionsCell, RowActionsHead } from '@/components/common/row-actions';
import { SearchInput } from '@/components/common/search-input';
import { SortableHead } from '@/components/common/sortable-head';
import { StatusTabs, statusTabs } from '@/components/common/status-tabs';
import { isFiltered, TableState } from '@/components/common/table-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useListCounts } from '@/lib/hooks/use-counts';
import { useListParams } from '@/lib/hooks/use-list-params';
import { dateOnlyOf, formatDate } from '@/lib/format';
import { accountKeys, accountsApi } from '../api/accounts.api';
import { useAccounts } from '../hooks/use-accounts';
import { useRoleOptions } from '../hooks/use-role-options';
import { AccountActions } from './account-actions';
import { AddAccountDialog } from './add-account-dialog';
import { AccountStatusBadge } from './account-status-badge';

const COLUMNS = 5;

export function AccountList() {
  const t = useTranslations('accounts');
  const label = useTranslations('label');
  const roleOptions = useRoleOptions();
  const { params, search, setSearch, setPage, setPageSize, filters, setFilter, sorting, clearFilters } =
    useListParams<{ role?: Role; status?: AccountStatus }>({});
  const { data, isLoading, error, isPlaceholderData } = useAccounts(params);
  const countQuery = { search, role: filters.role };
  const count = useListCounts({
    queryKey: accountKeys.counts(countQuery),
    queryFn: () => accountsApi.counts(countQuery),
  });
  const tabs = statusTabs({
    values: ACCOUNT_STATUSES,
    label: (status) => label(`accountStatus.${status}`),
    current: filters.status,
    onSelect: (value) => setFilter('status', value),
    total: count((c) => c.total),
    countOf: (status) => count((c) => c.by[status]),
  });
  /** Tên cột sắp xếp: gợi ý khi rê chuột và ô "Sắp xếp" trên điện thoại. */
  const sortLabels = {
    [AccountSortField.FULL_NAME]: t('field.fullName'),
    [AccountSortField.CREATED_AT]: t('field.createdAt'),
  };

  return (
    <>
      <PageHeader title={t('title')} actions={<AddAccountDialog />} />
      <ListCard
        refreshing={isPlaceholderData}
        tabs={<StatusTabs label={t('field.status')} items={tabs} />}
        toolbar={
          <ListToolbar
            search={<SearchInput value={search} onChange={setSearch} placeholder={t('search')} />}
            filters={[
              selectFilter({
                label: t('field.role'),
                value: filters.role,
                onChange: (value) => setFilter('role', value),
                options: roleOptions,
              }),
            ]}
            onClear={() => clearFilters(['status'])}
            sorting={sorting}
            sortLabels={sortLabels}
          />
        }
        footer={<PaginationBar meta={data?.meta} onPageChange={setPage} onPageSizeChange={setPageSize} />}
      >
        <Table className={CARD_TABLE_CLASS}>
          <TableHeader className="max-md:hidden">
            <TableRow>
              <SortableHead
                field={AccountSortField.FULL_NAME}
                by={sortLabels[AccountSortField.FULL_NAME]}
                {...sorting}
              >
                {t('field.account')}
              </SortableHead>
              <TableHead>{t('field.role')}</TableHead>
              <TableHead>{t('field.status')}</TableHead>
              <SortableHead field={AccountSortField.CREATED_AT} {...sorting}>
                {t('field.createdAt')}
              </SortableHead>
              <RowActionsHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableState
              colSpan={COLUMNS}
              isLoading={isLoading}
              error={error}
              isEmpty={data?.items.length === 0}
              filtered={isFiltered(search, filters)}
              emptyText={t('empty')}
            />
            {data?.items.map((account) => (
              <TableRow key={account.id} className={CARD_ACTION_ROW_CLASS}>
                <TableCell>
                  <PersonCell name={account.fullName} sub={account.email} />
                </TableCell>
                <TableCell className={CARD_CELL_WIDE}>{label(`role.${account.role}`)}</TableCell>
                {/* Điện thoại: không để ở góc, tên và email cần cả chiều ngang. */}
                <TableCell className={CARD_CELL_WIDE}>
                  <AccountStatusBadge status={account.status} />
                  {account.invitationSent === false && (
                    <span className="text-destructive mt-1 block text-xs">{t('invitationFailed')}</span>
                  )}
                </TableCell>
                <TableCell className={`${CARD_CELL_WIDE} tabular-nums`}>
                  <CardCellLabel>{t('field.createdAt')}</CardCellLabel>
                  {formatDate(dateOnlyOf(account.createdAt))}
                </TableCell>
                <RowActionsCell>
                  <RowActions menu={<AccountActions account={account} />} />
                </RowActionsCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ListCard>
    </>
  );
}

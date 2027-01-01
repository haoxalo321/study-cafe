'use client';

import { SECURITY_EVENT_TYPES } from '@cafe/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { dateRangeFilter } from '@/components/common/date-range-filter';
import { HelpTip } from '@/components/common/help-tip';
import { CARD_CELL_WIDE, CARD_PLAIN_ROW_CLASS, CARD_TABLE_CLASS } from '@/components/common/link-row';
import { ListCard } from '@/components/common/list-card';
import { selectFilter } from '@/components/common/list-filters';
import { ListToolbar } from '@/components/common/list-toolbar';
import { PageHeader } from '@/components/common/page-header';
import { PaginationBar } from '@/components/common/pagination-bar';
import { PersonCell } from '@/components/common/person-cell';
import { SearchInput } from '@/components/common/search-input';
import { isFiltered, TableState } from '@/components/common/table-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useListParams } from '@/lib/hooks/use-list-params';
import { useFormat } from '@/lib/i18n/use-format';
import { securityLogApi, type SecurityLogFilters, securityLogKeys } from '../api/security-log.api';
import { SecurityEventBadge } from './security-event-badge';

const COLUMNS = 3;

/** Nhật ký bảo mật (spec 04), mới nhất trên cùng. Chỉ đọc. */
export function SecurityLogList() {
  const t = useTranslations('security-log');
  const tCommon = useTranslations('common');
  const label = useTranslations('label');
  const { formatDateTime } = useFormat();
  const { params, search, setSearch, setPage, setPageSize, filters, setFilter, clearFilters } =
    useListParams<SecurityLogFilters>({});
  const { data, isLoading, error, isPlaceholderData } = useQuery({
    queryKey: securityLogKeys.list(params),
    queryFn: () => securityLogApi.list(params),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader
        title={t('title')}
        badge={<HelpTip label={tCommon('explain', { subject: t('title') })}>{t('help')}</HelpTip>}
      />
      <ListCard
        refreshing={isPlaceholderData}
        toolbar={
          <ListToolbar
            search={<SearchInput value={search} onChange={setSearch} placeholder={t('search')} />}
            filters={[
              selectFilter({
                label: t('event'),
                value: filters.type,
                onChange: (value) => setFilter('type', value),
                options: SECURITY_EVENT_TYPES.map((value) => ({
                  value,
                  label: label(`securityEvent.${value}`),
                })),
              }),
              dateRangeFilter(filters, setFilter),
            ]}
            onClear={() => clearFilters()}
          />
        }
        footer={<PaginationBar meta={data?.meta} onPageChange={setPage} onPageSizeChange={setPageSize} />}
      >
        <Table className={CARD_TABLE_CLASS}>
          <TableHeader className="max-md:hidden">
            <TableRow>
              <TableHead className="w-44">{t('time')}</TableHead>
              <TableHead>{t('event')}</TableHead>
              <TableHead>{t('account')}</TableHead>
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
            {data?.items.map((item) => (
              <TableRow key={item.id} className={CARD_PLAIN_ROW_CLASS}>
                <TableCell
                  className={`text-muted-foreground tabular-nums max-md:order-last ${CARD_CELL_WIDE}`}
                >
                  {formatDateTime(item.at)}
                </TableCell>
                <TableCell className="max-md:col-span-2">
                  <SecurityEventBadge item={item} />
                  {item.reason && (
                    <span className="text-muted-foreground mt-1 block text-xs">
                      {label(`loginFailure.${item.reason}`)}
                    </span>
                  )}
                </TableCell>
                <TableCell className="max-md:col-span-2">
                  {item.account ? (
                    <PersonCell name={item.account.fullName} sub={item.account.email} />
                  ) : (
                    <span className="text-muted-foreground text-sm">{t('unknownAccount')}</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ListCard>
    </>
  );
}

'use client';

import { EMAIL_KINDS, EMAIL_STATUSES, EmailStatus, EmailStatusFilter } from '@cafe/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { dateRangeFilter } from '@/components/common/date-range-filter';
import { HelpTip } from '@/components/common/help-tip';
import { CARD_ACTION_ROW_CLASS, CARD_CELL_WIDE, CARD_TABLE_CLASS } from '@/components/common/link-row';
import { ListCard } from '@/components/common/list-card';
import { selectFilter } from '@/components/common/list-filters';
import { ListToolbar } from '@/components/common/list-toolbar';
import { PageHeader } from '@/components/common/page-header';
import { PaginationBar } from '@/components/common/pagination-bar';
import { PersonCell } from '@/components/common/person-cell';
import { RowActions, RowActionsCell, RowActionsHead } from '@/components/common/row-actions';
import { SearchInput } from '@/components/common/search-input';
import { StatusBadge, Tone } from '@/components/common/status-badge';
import { isFiltered, TableState } from '@/components/common/table-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useListParams } from '@/lib/hooks/use-list-params';
import { useFormat } from '@/lib/i18n/use-format';
import { emailLogApi, type EmailLogFilters, emailLogKeys } from '../api/email-log.api';
import { ResendEmailButton } from './resend-email-button';

const COLUMNS = 5;

const STATUS_TONE: Record<EmailStatus, Tone> = {
  [EmailStatus.SENT]: Tone.SUCCESS,
  [EmailStatus.FAILED]: Tone.DANGER,
};

/** Nhật ký email (spec 05), mới nhất trên cùng. */
export function EmailLogList() {
  const t = useTranslations('email-log');
  const tCommon = useTranslations('common');
  const label = useTranslations('label');
  const { formatDateTime } = useFormat();
  const { params, search, setSearch, setPage, setPageSize, filters, setFilter, clearFilters } =
    useListParams<EmailLogFilters>({});
  const { data, isLoading, error, isPlaceholderData } = useQuery({
    queryKey: emailLogKeys.list(params),
    queryFn: () => emailLogApi.list(params),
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
                label: t('kind'),
                value: filters.kind,
                onChange: (value) => setFilter('kind', value),
                options: EMAIL_KINDS.map((value) => ({ value, label: label(`emailKind.${value}`) })),
              }),
              selectFilter({
                label: t('status'),
                value: filters.status,
                onChange: (value) => setFilter('status', value),
                options: [
                  ...EMAIL_STATUSES.map((value) => ({ value, label: label(`emailStatus.${value}`) })),
                  { value: EmailStatusFilter.NEEDS_RESEND, label: t('needsResend') },
                ],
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
              <TableHead>{t('recipient')}</TableHead>
              <TableHead>{t('kind')}</TableHead>
              <TableHead>{t('status')}</TableHead>
              <TableHead>{t('time')}</TableHead>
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
            {data?.items.map((item) => (
              <TableRow key={item.id} className={CARD_ACTION_ROW_CLASS}>
                <TableCell>
                  <PersonCell name={item.recipient.fullName} sub={item.recipient.email} />
                </TableCell>
                <TableCell className={CARD_CELL_WIDE}>{label(`emailKind.${item.kind}`)}</TableCell>
                <TableCell className={CARD_CELL_WIDE}>
                  <StatusBadge tone={STATUS_TONE[item.status]}>
                    {label(`emailStatus.${item.status}`)}
                  </StatusBadge>
                  {item.error && (
                    <span className="text-muted-foreground mt-1 block max-w-64 text-xs break-words whitespace-normal">
                      {item.error}
                    </span>
                  )}
                </TableCell>
                <TableCell className={`text-muted-foreground tabular-nums ${CARD_CELL_WIDE}`}>
                  {formatDateTime(item.at)}
                </TableCell>
                <RowActionsCell>
                  <RowActions primary={item.canResend && <ResendEmailButton item={item} />} menu={null} />
                </RowActionsCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ListCard>
    </>
  );
}

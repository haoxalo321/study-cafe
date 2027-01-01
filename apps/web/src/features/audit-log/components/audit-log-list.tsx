'use client';

import { AUDIT_ENTITIES, AuditAction, AuditActorKind, type AuditLogItem } from '@cafe/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { dateRangeFilter } from '@/components/common/date-range-filter';
import {
  CARD_CELL_INLINE,
  CARD_CELL_WIDE,
  CARD_ROW_CLASS,
  CARD_TABLE_CLASS,
  CardCellLabel,
  LinkRow,
} from '@/components/common/link-row';
import { ListCard } from '@/components/common/list-card';
import { linkFilter, selectFilter } from '@/components/common/list-filters';
import { ListToolbar } from '@/components/common/list-toolbar';
import { PageHeader } from '@/components/common/page-header';
import { PaginationBar } from '@/components/common/pagination-bar';
import { SearchInput } from '@/components/common/search-input';
import { isFiltered, TableState } from '@/components/common/table-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { auditLogDetailUrl } from '@/config/routes';
import { useFormat } from '@/lib/i18n/use-format';
import { useListParams } from '@/lib/hooks/use-list-params';
import { auditLogApi, type AuditLogFilters, auditLogKeys } from '../api/audit-log.api';
import { useAuditText } from '../hooks/use-audit-text';
import { AuditActor } from './audit-actor';
import { AuditActionBadge } from './audit-action-badge';

const COLUMNS = 5;

/** Nhật ký thay đổi (spec 04), mới nhất trên cùng. */
export function AuditLogList() {
  const t = useTranslations('audit-log');
  const { params, search, setSearch, setPage, setPageSize, filters, setFilter, clearFilters } =
    useListParams<AuditLogFilters>({});
  const { data, isLoading, error, isPlaceholderData } = useQuery({
    queryKey: auditLogKeys.list(params),
    queryFn: () => auditLogApi.list(params),
    placeholderData: keepPreviousData,
  });
  const { recordName } = useAuditText();
  const filtered = isFiltered(search, filters);

  return (
    <>
      <PageHeader title={t('title')} />
      <ListCard
        refreshing={isPlaceholderData}
        toolbar={
          <ListToolbar
            search={
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder={t('search')}
                className="w-80 max-sm:w-full"
              />
            }
            filters={[
              ...(filters.recordId
                ? [
                    linkFilter({
                      key: 'recordId',
                      label: data?.items[0] ? recordName(data.items[0]) : t('filter.record'),
                      onRemove: () => setFilter('recordId', undefined),
                    }),
                  ]
                : []),
              selectFilter({
                label: t('filter.entity'),
                value: filters.entity,
                onChange: (value) => setFilter('entity', value),
                options: AUDIT_ENTITIES.map((value) => ({ value, label: t(`entity.${value}`) })),
              }),
              selectFilter({
                label: t('filter.action'),
                value: filters.action,
                onChange: (value) => setFilter('action', value),
                options: Object.values(AuditAction).map((value) => ({ value, label: t(`action.${value}`) })),
              }),
              selectFilter({
                label: t('column.actor'),
                value: filters.actor,
                onChange: (value) => setFilter('actor', value),
                options: Object.values(AuditActorKind).map((value) => ({
                  value,
                  label: t(`actor.${value}`),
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
              <TableHead className="w-40">{t('column.at')}</TableHead>
              <TableHead className="min-w-44">{t('column.record')}</TableHead>
              <TableHead>{t('column.changes')}</TableHead>
              <TableHead>{t('column.actor')}</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableState
              colSpan={COLUMNS}
              isLoading={isLoading}
              error={error}
              isEmpty={data?.items.length === 0}
              emptyText={t('empty')}
              filtered={filtered}
            />
            {data?.items.map((item) => (
              <Row key={item.id} item={item} href={auditLogDetailUrl(item.id)} />
            ))}
          </TableBody>
        </Table>
      </ListCard>
    </>
  );
}

function Row({ item, href }: { item: AuditLogItem; href: string }) {
  const { formatDateTime } = useFormat();
  const t = useTranslations('audit-log');
  const { changedFields, recordName } = useAuditText();
  return (
    <LinkRow href={href} className={CARD_ROW_CLASS}>
      <TableCell className={`text-muted-foreground tabular-nums max-md:order-last ${CARD_CELL_WIDE}`}>
        {formatDateTime(item.at)}
      </TableCell>
      <TableCell className="min-w-44 max-md:col-span-2">
        <Link href={href} className="block font-medium wrap-anywhere hover:underline">
          {recordName(item)}
        </Link>
        {item.label && <span className="text-muted-foreground text-xs">{t(`entity.${item.entity}`)}</span>}
      </TableCell>
      <TableCell className={`${CARD_CELL_WIDE} ${CARD_CELL_INLINE} max-md:gap-2`}>
        <AuditActionBadge action={item.action} />
        {item.action === AuditAction.UPDATED && (
          <span className="text-muted-foreground block text-xs md:mt-1">{changedFields(item)}</span>
        )}
      </TableCell>
      <TableCell className={`${CARD_CELL_WIDE} ${CARD_CELL_INLINE}`}>
        <CardCellLabel>{t('column.actor')}</CardCellLabel>
        <AuditActor actor={item.actor} />
      </TableCell>
    </LinkRow>
  );
}

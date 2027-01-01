'use client';

import { foldText, PAGE_SIZE_DEFAULT, Permission } from '@cafe/shared';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ComponentType, type ReactNode, useId, useState } from 'react';
import {
  CARD_ACTION_ROW_CLASS,
  CARD_CELL_CORNER,
  CARD_CELL_WIDE,
  CARD_TABLE_CLASS,
  CardCellLabel,
} from '@/components/common/link-row';
import { ListCard } from '@/components/common/list-card';
import { PaginationBar } from '@/components/common/pagination-bar';
import { SearchInput } from '@/components/common/search-input';
import { RowActions, RowActionsCell, RowActionsHead } from '@/components/common/row-actions';
import { StatusBadge, Tone } from '@/components/common/status-badge';
import { TableState } from '@/components/common/table-state';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePermission } from '@/lib/auth/current-user-context';
import { usePagedRows } from '@/lib/hooks/use-paged-rows';
import { useFormat } from '@/lib/i18n/use-format';
import { cn } from '@/lib/utils';
import type { PriceApi } from '../api/price-list.api';
import { PriceActions } from './price-actions';
import type { PriceDialogProps } from './price-form-dialog';

interface PriceRow {
  id: string;
  name: string;
  price: number;
  stopped: boolean;
}

/** Cột riêng của một danh sách, đứng giữa tên và giá. */
export interface PriceColumn<TItem> {
  label: string;
  value: (item: TItem) => ReactNode;
}

/** Tên, các cột riêng, giá, trạng thái, thao tác. */
const SHARED_COLUMNS = 2;
const OWNER_COLUMNS = 2;

/** Một danh sách của bảng giá (spec 03 §5). Hai danh sách chỉ khác cột riêng và hộp thoại. */
export function PriceTable<TItem extends PriceRow>({
  title,
  nameLabel,
  addLabel,
  emptyText,
  queryKey,
  api,
  columns = [],
  detail,
  searchLabel,
  Dialog,
}: {
  title: string;
  nameLabel: string;
  addLabel: string;
  emptyText: string;
  queryKey: readonly string[];
  api: PriceApi<TItem, never>;
  columns?: PriceColumn<TItem>[];
  /** Dòng phụ dưới tên. */
  detail?: (item: TItem) => string | null;
  /** Gợi ý của ô tìm theo tên. Có thì ô tìm hiện khi danh sách dài hơn một trang (BR-9). */
  searchLabel?: string;
  Dialog: ComponentType<PriceDialogProps<TItem>>;
}) {
  const t = useTranslations('price-list');
  const titleId = useId();
  const canEdit = usePermission(Permission.PRICE_UPDATE);
  const { formatMoney } = useFormat();
  const [adding, setAdding] = useState(false);
  const { data, isLoading, error } = useQuery({ queryKey, queryFn: api.list });
  const [search, setSearch] = useState('');
  const searchable = !!searchLabel && !!data && data.length > PAGE_SIZE_DEFAULT;
  // Danh sách ngắn lại thì ô tìm ẩn đi, từ khóa cũ không được lọc ngầm.
  const term = searchable ? foldText(search) : '';
  const found = term ? data?.filter(({ name }) => foldText(name).includes(term)) : data;
  const { rows, paging } = usePagedRows(found, { pageSize: PAGE_SIZE_DEFAULT, resetKey: term });

  return (
    <section aria-labelledby={titleId}>
      <ListCard
        toolbar={
          <>
            <h2 id={titleId} className="font-semibold">
              {title}
            </h2>
            {searchable && (
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder={searchLabel}
                className="ml-auto w-64 max-sm:order-last max-sm:w-full"
              />
            )}
            {canEdit && (
              <Button
                variant="outline"
                className={cn('ml-auto max-md:h-10', searchable && 'sm:ml-0')}
                onClick={() => setAdding(true)}
              >
                <Plus aria-hidden />
                {addLabel}
              </Button>
            )}
          </>
        }
        footer={<PaginationBar {...paging} />}
      >
        <Table className={CARD_TABLE_CLASS}>
          <TableHeader className="max-md:hidden">
            <TableRow>
              <TableHead>{nameLabel}</TableHead>
              {columns.map(({ label }) => (
                <TableHead key={label}>{label}</TableHead>
              ))}
              <TableHead className="text-right">{t('field.price')}</TableHead>
              {canEdit && <TableHead>{t('field.status')}</TableHead>}
              {canEdit && <RowActionsHead />}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableState
              colSpan={SHARED_COLUMNS + columns.length + (canEdit ? OWNER_COLUMNS : 0)}
              isLoading={isLoading}
              error={error}
              isEmpty={found?.length === 0}
              emptyText={emptyText}
              filtered={term !== ''}
            />
            {rows.map((item) => {
              const note = detail?.(item);
              return (
                <TableRow key={item.id} className={CARD_ACTION_ROW_CLASS}>
                  <TableCell className="wrap-anywhere whitespace-normal">
                    <span className="font-medium">{item.name}</span>
                    {note && <span className="text-muted-foreground block text-xs">{note}</span>}
                  </TableCell>
                  {columns.map(({ label, value }) => (
                    <TableCell key={label} className={CARD_CELL_WIDE}>
                      <CardCellLabel>{label}</CardCellLabel>
                      {value(item)}
                    </TableCell>
                  ))}
                  <TableCell className={`text-right font-medium tabular-nums ${CARD_CELL_CORNER}`}>
                    {formatMoney(item.price)}
                  </TableCell>
                  {canEdit && (
                    // Điện thoại: "Đang bán" lặp ở mọi thẻ nên chỉ hiện khi ngừng bán.
                    <TableCell className={cn(CARD_CELL_WIDE, !item.stopped && 'max-md:hidden!')}>
                      <StatusBadge tone={item.stopped ? Tone.NEUTRAL : Tone.SUCCESS}>
                        {t(item.stopped ? 'status.stopped' : 'status.selling')}
                      </StatusBadge>
                    </TableCell>
                  )}
                  {canEdit && (
                    <RowActionsCell>
                      <RowActions menu={<PriceActions item={item} api={api} Dialog={Dialog} />} />
                    </RowActionsCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </ListCard>
      {canEdit && <Dialog open={adding} onOpenChange={setAdding} />}
    </section>
  );
}

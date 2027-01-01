import { AlertCircle, Inbox, SearchX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { TableCell, TableRow } from '@/components/ui/table';
import { useErrorText } from '@/lib/i18n/use-message-text';
import { IconTile } from '@/components/common/icon-tile';

/** Số dòng khung xám khi đang tải — đủ gợi hình bảng, không đẩy phân trang xuống quá xa. */
const SKELETON_ROWS = 5;
/** Độ rộng khung xám xoay vòng theo cột để trông giống dữ liệu thật hơn một khối đều. */
const SKELETON_WIDTHS = ['w-3/4', 'w-1/2', 'w-2/3', 'w-2/5'] as const;

/** Danh sách đang lọc/tìm kiếm? — để trạng thái rỗng nói "không có kết quả phù hợp" thay vì "chưa có dữ liệu". */
export function isFiltered(search: string, filters: object): boolean {
  return search.trim() !== '' || Object.values(filters).some((v) => v !== undefined && v !== '');
}

/**
 * Dòng trạng thái trong bảng: đang tải (khung xám) / lỗi / rỗng. Trả null khi đã có dữ liệu.
 * Mọi bảng dùng chung để 3 trạng thái hiển thị nhất quán (frontend.md).
 * Rỗng: `emptyText` (câu chính) + `emptyHint` (hướng dẫn làm gì tiếp) + `emptyAction` (nút); `filtered` → câu "không có kết quả phù hợp".
 */
export function TableState({
  colSpan,
  isLoading,
  error,
  isEmpty,
  emptyText,
  emptyHint,
  emptyAction,
  filtered = false,
}: {
  colSpan: number;
  isLoading: boolean;
  error: unknown;
  isEmpty: boolean;
  /** Có thể kèm link/nút (vd "Tìm vị trí"). */
  emptyText: ReactNode;
  emptyHint?: ReactNode;
  emptyAction?: ReactNode;
  /** Đang lọc/tìm kiếm (dùng `isFiltered`) → thay câu rỗng bằng gợi ý bỏ bộ lọc. */
  filtered?: boolean;
}) {
  const t = useTranslations('common');
  const errorText = useErrorText();
  if (!isLoading && !error && !isEmpty) return null;
  if (isLoading) {
    return Array.from({ length: SKELETON_ROWS }, (_, row) => (
      <TableRow key={row} className="hover:bg-transparent">
        {Array.from({ length: colSpan }, (_, col) => (
          <TableCell key={col}>
            {row === 0 && col === 0 && <span className="sr-only">{t('loading')}</span>}
            <Skeleton
              aria-hidden
              className={`h-4 ${SKELETON_WIDTHS[(row + col) % SKELETON_WIDTHS.length]}`}
            />
          </TableCell>
        ))}
      </TableRow>
    ));
  }
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className="py-14 text-center">
        {error ? (
          <span className="text-destructive inline-flex items-center gap-2 text-sm">
            <AlertCircle className="size-4" aria-hidden />
            {errorText(error)}
          </span>
        ) : (
          <div className="text-muted-foreground flex flex-col items-center gap-2 text-sm">
            <IconTile className="bg-muted size-10 rounded-full">
              {filtered ? (
                <SearchX className="size-5" aria-hidden />
              ) : (
                <Inbox className="size-5" aria-hidden />
              )}
            </IconTile>
            <span className="text-foreground font-medium">{filtered ? t('list.noMatch') : emptyText}</span>
            {(filtered || emptyHint) && (
              <span className="max-w-md">{filtered ? t('list.noMatchHint') : emptyHint}</span>
            )}
            {!filtered && emptyAction && <div className="mt-2">{emptyAction}</div>}
          </div>
        )}
      </TableCell>
    </TableRow>
  );
}

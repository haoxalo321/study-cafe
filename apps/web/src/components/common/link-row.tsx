'use client';

import { ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { MouseEvent, ReactNode } from 'react';
import { TableCell, TableHead, TableRow } from '@/components/ui/table';
import { rememberSequence } from '@/lib/record-sequence';
import { cn } from '@/lib/utils';

/** Phần tử tương tác bên trong dòng — bấm vào thì không mở chi tiết. */
const INTERACTIVE = 'a, button, input, select, textarea, label, [role="menuitem"], [role="checkbox"]';

/** Thuộc tính đánh dấu dòng mở chi tiết — đọc lại thứ tự các dòng khi người dùng mở 1 bản ghi. */
const ROW_HREF_ATTR = 'data-row-href';

/** Ghi thứ tự các dòng đang hiển thị (đúng lọc/sắp xếp/trang) → trang chi tiết có nút trước/sau. */
function rememberRows(row: HTMLTableRowElement) {
  const rows = row.parentElement?.querySelectorAll<HTMLTableRowElement>(`tr[${ROW_HREF_ATTR}]`) ?? [];
  rememberSequence([...rows].map((r) => r.getAttribute(ROW_HREF_ATTR) ?? '').filter(Boolean));
}

/** Số cột LinkRow tự thêm (mũi tên cuối dòng) — cộng vào `colSpan` của TableState. */
export const LINK_ROW_EXTRA_COLUMNS = 1;

/** Cột phụ: cửa sổ vừa thì nhường chỗ cho cột tên. Trang chi tiết vẫn có thông tin này. */
export const WIDE_ONLY_CLASS = 'md:max-xl:hidden';
/** Cột ít cần nhất: chỉ hiện khi cửa sổ rộng hẳn (từ 1400px). */
export const EXTRA_WIDE_ONLY_CLASS = 'md:max-[1400px]:hidden';

/**
 * Bảng → thẻ khi < 768px: đặt `CARD_TABLE_CLASS` lên `<Table>`, `max-md:hidden` lên
 * `<TableHeader>`, `CARD_ROW_CLASS` lên `LinkRow`; mỗi dòng thành lưới 2 cột `[nội dung | phụ]`, ô tự xuống dòng,
 * bỏ mũi tên cuối dòng. Ô tự đặt vị trí bằng `max-md:col-*`/`row-*`. Màn lớn giữ nguyên bảng.
 */
export const CARD_TABLE_CLASS = 'max-md:block max-md:[&_tbody]:block max-md:[&_tr]:block max-md:[&_td]:block';
/** Dòng thẻ cho bảng không mở chi tiết (không có mũi tên cuối — giữ ô cuối, vd cột thao tác). */
export const CARD_PLAIN_ROW_CLASS =
  'max-md:grid! max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-1.5 max-md:px-4 max-md:py-3 max-md:[&>td]:min-w-0! max-md:[&>td]:p-0! max-md:[&>td]:whitespace-normal';
/** Dòng thẻ có menu ⋯ (`RowActionsCell`): thêm cột thứ 3 ở góc trên phải cho ⋯. */
export const CARD_ACTION_ROW_CLASS = `${CARD_PLAIN_ROW_CLASS} max-md:grid-cols-[minmax(0,1fr)_auto_auto]!`;
export const CARD_ROW_CLASS = `${CARD_PLAIN_ROW_CLASS} max-md:[&>td:last-child]:hidden`;
/** Ô ở dạng thẻ: góc trên phải (trạng thái). */
export const CARD_CELL_CORNER = 'max-md:col-start-2 max-md:row-start-1 max-md:justify-self-end';
/** Ô ở dạng thẻ: hết chiều ngang dưới nội dung chính, chữ nhỏ. */
export const CARD_CELL_WIDE = 'max-md:col-span-2 max-md:text-xs max-md:text-muted-foreground';

/** Ô chọn ở dạng thẻ: hàng cuối của thẻ, kèm chữ "Chọn …" (`SelectBox children`). */
export const CARD_SELECT_CELL = 'max-md:order-last max-md:col-span-2';

/**
 * Hàng bảng số ở dạng thẻ (thống kê, chỉ số theo ngày): ô đầu (tên) 1 dòng `max-md:basis-full`, các ô số xếp ngang kèm
 * `CardCellLabel`. `flex!` thắng `[&_tr]:block` của `CARD_TABLE_CLASS`.
 */
export const CARD_NUMBER_ROW_CLASS =
  'max-md:flex! max-md:flex-wrap max-md:gap-x-4 max-md:gap-y-1 max-md:px-4 max-md:py-3 max-md:[&>td]:p-0! max-md:[&>td]:text-left';

/** Ô có nhãn ở dạng thẻ: nhãn + giá trị cùng 1 hàng (giá trị là khối `div`). Ghép với `CARD_CELL_WIDE`. */
export const CARD_CELL_INLINE = 'max-md:flex! max-md:flex-wrap max-md:items-center max-md:gap-x-1';

/** Nhãn ô chỉ hiện ở dạng thẻ (màn lớn đã có tiêu đề cột) — vd "Ngày tạo: …". */
export function CardCellLabel({ children }: { children: ReactNode }) {
  return <span className="text-muted-foreground mr-1 text-xs font-normal md:hidden">{children}:</span>;
}

/**
 * Dòng bảng mở trang chi tiết khi bấm vào bất kỳ đâu trên dòng.
 * - Ô đầu tiên vẫn nên là `<Link>` thật để dùng được bàn phím / mở tab mới.
 * - Bấm nút/menu trong dòng không kích hoạt; Ctrl/⌘ + bấm mở tab mới.
 * - Click từ portal (dialog, dropdown mở từ dòng) không tính — kiểm bằng DOM `contains`.
 * - Bảng có menu ⋯ → `chevron={false}`: cuối dòng chỉ còn ⋯, không có 2 biểu tượng cạnh nhau.
 * - Mở bản ghi (bấm dòng hoặc link ô đầu) → ghi thứ tự các dòng cho nút trước/sau ở trang chi tiết.
 */
export function LinkRow({
  href,
  children,
  className,
  chevron = true,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  chevron?: boolean;
}) {
  const router = useRouter();

  function onClick(event: MouseEvent<HTMLTableRowElement>) {
    const target = event.target as HTMLElement;
    if (!event.currentTarget.contains(target)) return;
    // Link ô đầu tự điều hướng — vẫn ghi thứ tự dòng; nút/menu khác trong dòng thì không.
    if (target.closest('a')?.getAttribute('href') === href) rememberRows(event.currentTarget);
    if (target.closest(INTERACTIVE)) return;
    if (window.getSelection()?.toString()) return; // đang bôi đen để copy
    rememberRows(event.currentTarget);
    if (event.metaKey || event.ctrlKey) window.open(href, '_blank', 'noopener');
    else router.push(href);
  }

  return (
    <TableRow
      {...{ [ROW_HREF_ATTR]: href }}
      className={cn('group cursor-pointer', className)}
      onClick={onClick}
    >
      {children}
      {chevron && (
        <TableCell className="w-10 pl-0! text-right">
          <ChevronRight
            aria-hidden
            className="text-muted-foreground/50 group-hover:text-primary inline size-4 transition-transform group-hover:translate-x-0.5"
          />
        </TableCell>
      )}
    </TableRow>
  );
}

/** Tiêu đề cột trống tương ứng mũi tên của LinkRow. */
export function LinkRowHead() {
  return <TableHead aria-hidden className="w-10 pl-0!" />;
}

'use client';

import { Ellipsis, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ComponentProps, type ReactNode, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { TableCell, TableHead } from '@/components/ui/table';
import { cn } from '@/lib/utils';

export interface RowAction {
  /** Bắt đầu bằng động từ, không tự gõ "…". */
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  /** Còn một bước xác nhận / nhập lý do sau khi chọn → thêm "…". */
  confirms?: boolean;
  /** Khó hoàn tác → cuối menu, sau vạch ngăn, chữ đỏ. */
  destructive?: boolean;
  /** Chưa làm được: mục vẫn hiện nhưng mờ đi, kèm lý do ở dòng dưới. */
  disabledReason?: string;
}

/** `false` / `null` cho phép viết `điều_kiện && {...}` ngay trong danh sách. */
export type RowActionItem = RowAction | false | null | undefined;

/**
 * Menu ⋯ của một dòng / một mục: luôn hiển thị, việc khó hoàn tác tự xuống cuối.
 * Không còn việc nào → không hiện. Hộp thoại đặt ngoài menu, mở bằng `useMenuDialog`.
 * `header`: ⋯ đứng cuối cụm nút ở đầu trang chi tiết, có viền như các nút bên cạnh.
 */
export function RowActionsMenu({
  label,
  actions,
  header,
}: {
  label: string;
  actions: RowActionItem[];
  header?: boolean;
}) {
  // Chạy việc đã chọn SAU khi menu đóng và ⋯ nhận lại focus: hộp thoại mở lúc đó mới nhớ đúng chỗ để trả về khi đóng
  //. Chạy ngay thì hộp nhớ mục menu sắp bị gỡ → đóng hộp là mất vị trí bàn phím.
  const pending = useRef<(() => void) | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = actions.filter((a): a is RowAction => !!a);
  if (items.length === 0) return null;
  const normal = items.filter((a) => !a.destructive);
  const destructive = items.filter((a) => a.destructive);

  const render = ({
    label: text,
    icon: Icon,
    onSelect,
    confirms,
    destructive: danger,
    disabledReason,
  }: RowAction) => (
    <DropdownMenuItem
      key={text}
      variant={danger && !disabledReason ? 'destructive' : 'default'}
      disabled={!!disabledReason}
      className="max-md:min-h-10"
      onSelect={() => {
        pending.current = onSelect;
      }}
    >
      <Icon aria-hidden />
      <span>
        {text}
        {confirms && !disabledReason && '…'}
        {disabledReason && <span className="block max-w-60 text-xs">{disabledReason}</span>}
      </span>
    </DropdownMenuItem>
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={trigger}
          size="icon"
          variant={header ? 'outline' : 'ghost'}
          aria-label={label}
          className={cn(
            'max-md:size-10',
            !header &&
              'text-muted-foreground hover:text-foreground data-[state=open]:bg-muted data-[state=open]:text-foreground',
          )}
        >
          <Ellipsis aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-auto min-w-44"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus();
          pending.current?.();
          pending.current = null;
        }}
      >
        {normal.map(render)}
        {normal.length > 0 && destructive.length > 0 && <DropdownMenuSeparator />}
        {destructive.map(render)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Thao tác của một dòng (đặt trong `RowActionsCell`): tối đa một nút chữ (`primary`, bước tiếp theo) + `menu` ⋯.
 * Ở dạng thẻ: ⋯ ở góc trên phải, nút chữ hết chiều ngang cuối thẻ. `header`: đầu trang chi tiết, không có thẻ.
 */
export function RowActions({
  primary,
  menu,
  header,
}: {
  primary?: ReactNode;
  menu: ReactNode;
  header?: boolean;
}) {
  if (header)
    return (
      <>
        {primary}
        {menu}
      </>
    );
  return (
    <>
      {primary && (
        <div className="max-md:order-last max-md:col-span-full max-md:mt-1.5 max-md:[&>button]:h-10 max-md:[&>button]:w-full">
          {primary}
        </div>
      )}
      <div className="max-md:col-start-3 max-md:row-start-1 max-md:-my-1.5 max-md:-mr-2">{menu}</div>
    </>
  );
}

/**
 * Bảng rộng hơn khung thì cột thao tác đứng yên ở mép phải, không phải cuộn ngang mới thấy ⋯. Nền phải đặc để
 * che chữ trượt bên dưới, nên trộn sẵn màu nền nửa trong suốt của dòng (`bg-muted/50`) với nền thẻ. Dải mờ
 * bên trái chỉ thấy khi có chữ trượt qua.
 */
const STICKY_CLASS =
  'md:sticky md:right-0 md:z-1 md:pl-1 md:before:pointer-events-none md:before:absolute md:before:inset-y-0 md:before:-left-2 md:before:w-2 md:before:bg-linear-to-r md:before:from-transparent md:before:to-(--cell) md:bg-(--cell)';
const TINTED = '[--cell:var(--muted)]';
const TINTED_WITH_ROW =
  '[--cell:var(--card)] [tr:hover>&]:[--cell:color-mix(in_srgb,var(--muted)_50%,var(--card))] [tr:has([aria-expanded=true])>&]:[--cell:color-mix(in_srgb,var(--muted)_50%,var(--card))]';

/**
 * Ô cuối dòng chứa `RowActions`. Dòng dùng `CARD_ACTION_ROW_CLASS` để ⋯ và nút chữ xếp đúng chỗ ở dạng thẻ. Thẻ 2 cột
 * mà chỉ có ⋯ → truyền `cardClassName={CARD_CELL_CORNER}`.
 */
export function RowActionsCell({
  children,
  cardClassName = 'max-md:contents!',
}: {
  children?: ReactNode;
  cardClassName?: string;
}) {
  return (
    <TableCell className={cn(STICKY_CLASS, TINTED_WITH_ROW, cardClassName)}>
      <div className="flex items-center justify-end gap-1.5 max-md:contents">{children}</div>
    </TableCell>
  );
}

/** Tiêu đề cột thao tác: không hiện chữ, máy đọc màn hình vẫn đọc được. */
export function RowActionsHead() {
  const t = useTranslations('common');
  return (
    <TableHead className={cn(STICKY_CLASS, TINTED, 'w-px')}>
      <span className="sr-only">{t('actions')}</span>
    </TableHead>
  );
}

/**
 * Nút biểu tượng trong bảng nhỏ chỉ có 1–2 việc: "Xóa" xám, đỏ khi rê chuột. `label` nêu rõ đối tượng cho máy
 * đọc màn hình, `title` là tên việc hiện khi rê chuột.
 */
export function RowIconButton({
  icon: Icon,
  label,
  title,
  destructive,
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, 'children' | 'size' | 'variant'> & {
  icon: LucideIcon;
  label: string;
  title: string;
  destructive?: boolean;
}) {
  return (
    <Button
      size="icon-sm"
      variant="ghost"
      aria-label={label}
      title={title}
      className={cn(
        'text-muted-foreground max-md:size-10',
        destructive && 'hover:text-destructive',
        className,
      )}
      {...props}
    >
      <Icon aria-hidden />
    </Button>
  );
}

import type { ReactNode } from 'react';
import { EMPTY_VALUE } from '@/lib/format';
import { cn } from '@/lib/utils';

const COLUMNS = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  /** Dải thông tin ngắn ở đầu khối (thời gian, tiến độ, hạn…). */
  4: 'grid-cols-2 lg:grid-cols-4',
  /** Hộp thoại nhiều giá trị ngắn: điện thoại vẫn xếp hai cột để không phải cuộn dài. */
  pair: 'grid-cols-2',
} as const;

/** Lưới nhãn – giá trị (trang chi tiết, hộp thoại chi tiết). Trang chi tiết thường dùng 2 cột, hộp thoại 1 cột. */
export function InfoList({ children, columns = 1 }: { children: ReactNode; columns?: keyof typeof COLUMNS }) {
  return <dl className={cn('grid gap-x-8 gap-y-5 text-sm', COLUMNS[columns])}>{children}</dl>;
}

/**
 * 1 ô nhãn – giá trị; giá trị rỗng hiện `—`. `preLine` giữ xuống dòng; `wide` chiếm cả hàng (văn bản dài).
 * `optional`: trường phụ — rỗng thì ẩn hẳn ô, không rải "—" làm loãng thẻ.
 * Trường nghiệp vụ mà "chưa có" chính là thông tin thì giữ "—".
 */
export function InfoRow({
  label,
  children,
  preLine,
  wide,
  optional,
}: {
  label: string;
  children: ReactNode;
  preLine?: boolean;
  wide?: boolean;
  optional?: boolean;
}) {
  if (optional && (children === null || children === undefined || children === '' || children === false))
    return null;
  return (
    <div className={cn('min-w-0', wide && 'col-span-full')}>
      <dt className="text-muted-foreground mb-1 text-xs font-medium">{label}</dt>
      <dd className={cn('wrap-anywhere', preLine && 'whitespace-pre-line')}>{children ?? EMPTY_VALUE}</dd>
    </div>
  );
}

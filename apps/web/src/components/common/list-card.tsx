import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Khung chuẩn của 1 danh sách: card trắng = thanh công cụ (tìm kiếm, bộ lọc) + bảng + phân trang.
 * Mọi trang danh sách dùng khung này để giao diện nhất quán (frontend.md).
 */
export function ListCard({
  tabs,
  toolbar,
  bulk,
  footer,
  children,
  className,
  refreshing = false,
}: {
  /** Hàng thẻ trạng thái (`<StatusTabs />`), trên thanh công cụ. */
  tabs?: ReactNode;
  /** Ô tìm kiếm, bộ lọc — đặt trái; nút phụ có thể thêm `ml-auto`. */
  toolbar?: ReactNode;
  /** Hàng thao tác với nhiều dòng (`<BulkBar />`), ngay trên bảng. */
  bulk?: ReactNode;
  /** Thường là `<PaginationBar />`. */
  footer?: ReactNode;
  /** Bỏ trống khi khung chỉ có hàng thẻ (danh sách bên dưới là các thẻ rời). */
  children?: ReactNode;
  className?: string;
  /** Đang lấy trang / bộ lọc mới mà bảng còn dữ liệu cũ (`isPlaceholderData`) → làm mờ bảng. */
  refreshing?: boolean;
}) {
  return (
    // `overflow-clip` (không phải `hidden`): vẫn cắt góc bo mà `BulkBar` đứng yên được khi cuộn trang.
    <div className={cn('bg-card overflow-clip rounded-xl border shadow-xs', className)}>
      {tabs}
      {toolbar && (
        <div className="flex flex-wrap items-center gap-2 border-b px-5 py-3 max-md:px-4">{toolbar}</div>
      )}
      {bulk}
      <div
        aria-busy={refreshing}
        className={cn(
          'relative transition-opacity duration-150',
          // Chờ 150 ms mới mờ: mạng nhanh thì không nháy.
          // Vẫn nhận chuột: mỗi dòng gắn với một bản ghi, chặn thì cú nhấn lúc mạng chậm bị mất.
          refreshing && 'opacity-50 delay-150',
        )}
      >
        {children}
      </div>
      {footer}
    </div>
  );
}

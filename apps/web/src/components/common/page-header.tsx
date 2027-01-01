import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Breadcrumbs } from './breadcrumbs';
import { PageTitle } from './page-title';

export function PageHeader({
  title,
  description,
  actions,
  back,
  badge,
  eyebrow,
  inlineDescription,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  /** Trạng thái hiển thị cạnh tiêu đề (trang chi tiết). */
  badge?: ReactNode;
  /** Nhãn nhỏ trên tiêu đề (vd vai trò ở trang chủ). */
  eyebrow?: ReactNode;
  /** Mô tả là 1 dòng chữ (có thể chứa link) — sát tiêu đề như mô tả dạng chuỗi, không cách xa như khối chip. */
  inlineDescription?: boolean;
}) {
  return (
    <div className="mb-6">
      {typeof title === 'string' && <PageTitle title={title} />}
      <Breadcrumbs parent={back} current={typeof title === 'string' ? title : undefined} />
      {eyebrow && (
        <span className="bg-primary/10 text-primary mb-3 inline-block rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase">
          {eyebrow}
        </span>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        {/* `min-w-60`: hết chỗ thì nút xuống dòng, không ép tiêu đề thành cột 1 từ. */}
        <div className="flex min-w-60 flex-1 flex-wrap items-center gap-3">
          {/* `wrap-anywhere`: tên dài không dấu cách (dữ liệu nhập) tự ngắt, không đẩy trang tràn ngang. */}
          <h1 className="font-display page-title min-w-0 text-2xl font-semibold tracking-tight wrap-anywhere">
            {title}
          </h1>
          {badge}
        </div>
        {/* max-w-full: màn hẹp cụm nút xuống dòng riêng thì tự gói dòng, không tràn ra ngoài. */}
        {/* Điện thoại: mọi nút cao 40 px, thẳng hàng với ⋯. */}
        {actions && (
          <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2 max-md:[&_[data-size]]:h-10">
            {actions}
          </div>
        )}
      </div>
      {description && (
        // Mô tả/khối chip chiếm cả chiều ngang (không bị cụm nút bên phải ép hẹp — nhất là trên điện thoại).
        // Câu mô tả (chuỗi) sát tiêu đề; khối tóm tắt (chip) cách xa hơn để không dính gạch chân tiêu đề.
        <div
          className={cn(
            'text-muted-foreground text-sm wrap-anywhere',
            typeof description === 'string' || inlineDescription ? 'mt-1.5' : 'mt-4',
          )}
        >
          {description}
        </div>
      )}
    </div>
  );
}

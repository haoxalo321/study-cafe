import { ErrorCode } from '@cafe/shared';
import { AlertCircle, ArrowLeft, SearchX } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { ApiRequestError } from '@/lib/api/api-error';
import { useErrorText } from '@/lib/i18n/use-message-text';
import { HelpTip } from './help-tip';
import { OptionalMark } from './optional-mark';
import { cn } from '@/lib/utils';
import { IconTile } from '@/components/common/icon-tile';

const HTTP_NOT_FOUND = 404;

/** Không có bản ghi, hoặc mã trên địa chỉ sai dạng (gõ thiếu, sao chép hỏng): với người dùng là một. */
const isMissing = (error: unknown) =>
  error instanceof ApiRequestError &&
  (error.status === HTTP_NOT_FOUND || error.code === ErrorCode.VALIDATION_FAILED);

/**
 * Bố cục trang chi tiết: cột chính rộng + cột phụ.
 * Trên màn hẹp cột phụ xuống dưới.
 */
export function DetailLayout({
  main,
  aside,
  asideFirstOnMobile,
}: {
  main: ReactNode;
  aside?: ReactNode;
  /** < 1024px: cột phụ lên trước cột chính — khi cột phụ ngắn, chứa việc cần làm ngay. */
  asideFirstOnMobile?: boolean;
}) {
  // Không có cột phụ (trang 1 bảng ngắn) → giới hạn bề rộng, không kéo nhãn – giá trị cách nhau cả màn hình.
  if (!aside) return <div className="max-w-4xl space-y-6">{main}</div>;
  return (
    <div className="grid items-start gap-6 xl:grid-cols-3">
      <div className="min-w-0 space-y-6 xl:col-span-2">{main}</div>
      <div className={cn('min-w-0 space-y-6', asideFirstOnMobile && 'max-lg:order-first')}>{aside}</div>
    </div>
  );
}

/**
 * Khối nội dung có tiêu đề. `flush` = nội dung sát viền (bảng).
 * `status`: nhãn trạng thái ngắn cạnh tiêu đề (vd "Chưa nộp"). Không có `children` → thẻ chỉ còn 1 hàng tiêu đề
 * (trạng thái rỗng gọn, không chiếm 1 thẻ cao chỉ để nói "chưa có").
 */
export function SectionCard({
  title,
  optional,
  description,
  help,
  status,
  actions,
  children,
  flush,
  footer,
  className,
  id,
}: {
  /** Đích cuộn của mục lục trong trang (`#id`) — kèm `scroll-mt` để không bị thanh dính che. */
  id?: string;
  title: ReactNode;
  /** Cả mục không bắt buộc: ghi một lần ở tiêu đề, các ô bên trong không ghi lại. */
  optional?: boolean;
  /** Dữ liệu ngắn (vd "12 tiêu chí"). Câu giải thích → dùng `help`. */
  description?: ReactNode;
  /** Giải thích, ẩn sau icon "?" cạnh tiêu đề. */
  help?: ReactNode;
  status?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  flush?: boolean;
  /** Thường là `<PaginationBar />` của bảng con. */
  footer?: ReactNode;
  className?: string;
}) {
  const t = useTranslations('common');
  const hasBody = children !== undefined && children !== null && children !== false;
  return (
    <section
      id={id}
      className={cn('bg-card scroll-mt-28 overflow-hidden rounded-xl border shadow-xs', className)}
    >
      {/* Ô thao tác rộng (lọc + nút) xuống dòng khi hẹp — không ép tiêu đề thành cột 1 từ. */}
      <div
        className={cn(
          'flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-5 py-4',
          hasBody && 'border-b',
        )}
      >
        <div className="min-w-48 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="text-base font-semibold">
              {title}
              {optional && <OptionalMark />}
            </h2>
            {help && (
              <HelpTip label={typeof title === 'string' ? t('explain', { subject: title }) : t('help')}>
                {help}
              </HelpTip>
            )}
            {status}
          </div>
          {description && <p className="text-muted-foreground mt-0.5 text-sm">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {hasBody && <div className={flush ? undefined : 'px-5 py-4'}>{children}</div>}
      {footer}
    </section>
  );
}

/**
 * Trạng thái khi chưa có dữ liệu chi tiết: đang tải (khung xám) / không tìm thấy (404 — gồm cả ngoài phạm vi) / lỗi khác.
 * Dùng: `if (!data) return <DetailState isLoading={isLoading} error={error} back={back} />`.
 */
export function DetailState({
  isLoading,
  error,
  back,
}: {
  isLoading: boolean;
  error: unknown;
  /** Không có = trang gốc của khu vực. */
  back?: { href: string; label: string };
}) {
  const t = useTranslations('common.detail');
  const errorText = useErrorText();
  if (isLoading || !error) {
    return (
      <div aria-busy="true" className="space-y-6">
        <div className="bg-muted h-5 w-40 animate-pulse rounded" />
        <div className="bg-muted h-8 w-80 animate-pulse rounded" />
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="bg-card h-64 animate-pulse rounded-xl border xl:col-span-2" />
          <div className="bg-card h-64 animate-pulse rounded-xl border" />
        </div>
      </div>
    );
  }
  const notFound = isMissing(error);
  const Icon = notFound ? SearchX : AlertCircle;
  return (
    <div className="bg-card mx-auto mt-10 flex max-w-md flex-col items-center rounded-xl border px-8 py-12 text-center shadow-xs">
      <IconTile className="bg-muted size-12 rounded-full">
        <Icon className="text-muted-foreground size-6" aria-hidden />
      </IconTile>
      <h1 className="mt-4 text-lg font-semibold">{t(notFound ? 'notFound' : 'failed')}</h1>
      <p className="text-muted-foreground mt-1 text-sm">{notFound ? t('notFoundHint') : errorText(error)}</p>
      {back && (
        <Button asChild variant="outline" className="mt-6">
          <Link href={back.href}>
            <ArrowLeft aria-hidden />
            {back.label}
          </Link>
        </Button>
      )}
    </div>
  );
}

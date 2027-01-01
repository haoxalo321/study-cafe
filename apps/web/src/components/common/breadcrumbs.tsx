'use client';

import { ArrowLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { useCanGoBack } from '@/components/layout/navigation-history';
import { sectionOf, visibleSections } from '@/config/navigation';
import { useCurrentUser } from '@/lib/auth/current-user-context';
import { trackRecentRecord, useRecentRecords } from '@/lib/recent-records';
import { RecordPager } from './record-pager';

const BACK_CLASS =
  'bg-card text-muted-foreground hover:text-foreground hover:border-primary/40 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors disabled:pointer-events-none disabled:opacity-50';

const pathOf = (href: string) => href.split('?')[0];

interface Crumb {
  label: string;
  href?: string;
}

/**
 * Đường dẫn trang (Trang chủ › mục menu › trang cha › trang hiện tại) + nút "Quay lại", có ở mọi trang.
 * Tự dựng từ menu (`config/navigation.ts`); trang chi tiết truyền `parent` (trang cha) và `current` (tên bản ghi).
 * Trang mở đầu cũng là một mục menu ngang hàng nên "Trang chủ" là cấp riêng, không lấy tên mục đó.
 * Trang chi tiết (có `parent` + `current`) tự vào danh sách "xem gần đây" của ô tìm nhanh, và hiện nút bản ghi trước/sau
 * khi mở từ một danh sách (`RecordPager`).
 */
export function Breadcrumbs({ parent, current }: { parent?: Crumb & { href: string }; current?: string }) {
  const t = useTranslations('common');
  const tNav = useTranslations('nav');
  const pathname = usePathname();
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const user = useCurrentUser();
  const home = visibleSections(user.permissions)[0]?.items[0];
  const section = sectionOf(pathname);
  const sectionLabel = section && tNav(`item.${section.label}`);
  const recent = useRecentRecords(user.id);
  const recentSub = [...new Set([sectionLabel, parent?.label].filter(Boolean))].join(' · ');

  useEffect(() => {
    // Màn hình con của chính trang này (thêm, sửa) không phải bản ghi để xem lại.
    if (parent && current && pathOf(parent.href) !== pathname)
      trackRecentRecord(user.id, { href: pathname, name: current, sub: recentSub }, recent);
  }, [parent, current, pathname, recentSub, recent, user.id]);

  const trail: Crumb[] = [];
  const push = (c: Crumb) => {
    const same = trail.find((x) => x.href && c.href && pathOf(x.href) === pathOf(c.href));
    // Cùng một trang: giữ địa chỉ sau, có thể kèm bộ lọc hoặc ngày đang xem.
    if (same) same.href = c.href;
    else trail.push(c);
  };
  const onSectionPage = section?.href === pathname && !parent;
  if (section && sectionLabel) push({ label: sectionLabel, href: onSectionPage ? undefined : section.href });
  if (parent) push(parent);
  // Trang hiện tại: tên bản ghi. Trang chính là mục menu → dùng nhãn menu (tiêu đề dài hơn không thêm 1 cấp giả).
  const last = trail.at(-1);
  if (!onSectionPage && current && current !== last?.label) trail.push({ label: current });
  else if (last?.href === pathname) delete last.href;

  if (trail.length === 0) return null;
  const crumbs = home ? [{ label: t('homePage'), href: home.href }, ...trail] : trail;
  const fallback = parent?.href ?? crumbs.findLast((c) => c.href && c.href !== pathname)?.href;

  return (
    <div className="mb-3 flex min-w-0 items-center gap-3 print:hidden">
      {/* Mở thẳng bằng liên kết thì không có trang trước: về trang cha. Đang ở trang chủ thì nút mờ đi, không mất chỗ. */}
      {canGoBack || !fallback ? (
        <button type="button" disabled={!canGoBack} onClick={() => router.back()} className={BACK_CLASS}>
          <ArrowLeft className="size-4" aria-hidden />
          {t('back')}
        </button>
      ) : (
        <Link href={fallback} className={BACK_CLASS}>
          <ArrowLeft className="size-4" aria-hidden />
          {t('back')}
        </Link>
      )}
      <nav aria-label={t('breadcrumb')} className="min-w-0">
        <ol className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-sm">
          {crumbs.map((c, i) => {
            const isLast = i === crumbs.length - 1;
            return (
              // Mũi tên nằm trong mục → ẩn cùng mục trên màn hẹp (màn hẹp chỉ hiện trang hiện tại).
              <li
                key={`${c.label}-${i}`}
                className={
                  isLast
                    ? 'text-foreground flex min-w-0 items-center gap-1.5 font-medium'
                    : 'flex shrink-0 items-center gap-1.5 max-sm:hidden'
                }
              >
                {i > 0 && (
                  <ChevronRight
                    className={
                      isLast ? 'size-3.5 shrink-0 opacity-60 max-sm:hidden' : 'size-3.5 shrink-0 opacity-60'
                    }
                    aria-hidden
                  />
                )}
                {c.href ? (
                  <Link href={c.href} className="hover:text-foreground truncate hover:underline">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="truncate">
                    {c.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <RecordPager />
    </div>
  );
}

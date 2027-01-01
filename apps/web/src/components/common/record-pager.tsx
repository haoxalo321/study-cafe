'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect } from 'react';
import { isPlainShortcut } from '@/lib/keyboard';
import { useRecordPosition } from '@/lib/record-sequence';
import { cn } from '@/lib/utils';

/** J = bản ghi sau, K = bản ghi trước (quy ước của Gmail, Jira, Linear). */
export const RECORD_KEY = { NEXT: 'j', PREV: 'k' } as const;

const STEP =
  'text-muted-foreground hover:text-foreground hover:bg-muted grid size-8 place-items-center rounded-full';

/**
 * "‹ 2 / 6 ›" trên trang chi tiết mở từ một danh sách: đi tiếp bản ghi trước/sau trong đúng danh sách đó
 * (bộ lọc, sắp xếp, trang đang xem) — duyệt lần lượt từng mục không phải quay lại danh sách.
 * Đi bằng `replace` để "Quay lại" vẫn về thẳng danh sách. Không mở từ danh sách → không hiện.
 */
export function RecordPager() {
  const t = useTranslations('common.record');
  const pathname = usePathname();
  const router = useRouter();
  const position = useRecordPosition(pathname);
  const prev = position?.prev;
  const next = position?.next;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isPlainShortcut(event)) return;
      const key = event.key.toLowerCase();
      const target = key === RECORD_KEY.NEXT ? next : key === RECORD_KEY.PREV ? prev : undefined;
      if (!target) return;
      event.preventDefault();
      router.replace(target);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [prev, next, router]);

  if (!position) return null;
  return (
    <nav aria-label={t('label')} className="ml-auto flex shrink-0 items-center gap-1 text-sm">
      <Step href={prev} label={t('previous', { key: RECORD_KEY.PREV.toUpperCase() })}>
        <ChevronLeft className="size-4" aria-hidden />
      </Step>
      <span className="text-muted-foreground tabular-nums" aria-live="polite">
        <span className="text-foreground font-medium">{position.index + 1}</span> / {position.total}
      </span>
      <Step href={next} label={t('next', { key: RECORD_KEY.NEXT.toUpperCase() })}>
        <ChevronRight className="size-4" aria-hidden />
      </Step>
    </nav>
  );
}

function Step({ href, label, children }: { href?: string; label: string; children: ReactNode }) {
  if (!href) {
    return (
      <span aria-disabled className={cn(STEP, 'pointer-events-none opacity-40')}>
        {children}
        <span className="sr-only">{label}</span>
      </span>
    );
  }
  return (
    <Link href={href} replace aria-label={label} title={label} className={STEP}>
      {children}
    </Link>
  );
}

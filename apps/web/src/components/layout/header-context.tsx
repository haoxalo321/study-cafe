'use client';

import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { IconTile } from '@/components/common/icon-tile';
import { sectionOf } from '@/config/navigation';
import { useFormat } from '@/lib/i18n/use-format';

const NO_SUBSCRIBE = () => () => {};
const SERVER_TODAY = () => null;

/** Ngữ cảnh trên thanh trên: dòng nhỏ = hôm nay, dòng chính = mục đang mở (icon + tên). */
export function HeaderContext() {
  const t = useTranslations('nav');
  const { formatToday } = useFormat();
  const item = sectionOf(usePathname());
  const Icon = item?.icon;
  // Ngày chỉ tính ở trình duyệt (server trả null → không lệch hydration lúc qua nửa đêm).
  const today = useSyncExternalStore(NO_SUBSCRIBE, formatToday, SERVER_TODAY);

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      {Icon && (
        <IconTile className="bg-accent text-primary hidden size-9 rounded-lg sm:grid">
          <Icon className="size-[18px]" aria-hidden />
        </IconTile>
      )}
      <div className="min-w-0 leading-tight">
        <div className="text-muted-foreground truncate text-xs first-letter:uppercase">{today}</div>
        {item && <div className="truncate text-sm font-semibold">{t(`item.${item.label}`)}</div>}
      </div>
    </div>
  );
}

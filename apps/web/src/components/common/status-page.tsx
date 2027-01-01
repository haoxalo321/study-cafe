import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { IconTile } from '@/components/common/icon-tile';
import { Tone } from '@/components/common/status-badge';
import { BrandMark, CopyrightNote } from '@/components/layout/brand';
import { cn } from '@/lib/utils';

/**
 * Trang trạng thái toàn màn hình (404, lỗi hệ thống): mã lỗi lớn + lời giải thích + lối ra rõ ràng.
 * Dùng cho `app/not-found.tsx`, `app/error.tsx`, `app/global-error.tsx` — không phụ thuộc phiên đăng nhập.
 */
export function StatusPage({
  icon: Icon,
  code,
  title,
  description,
  actions,
  embedded = false,
}: {
  icon: LucideIcon;
  code?: string;
  title: string;
  description: ReactNode;
  actions: ReactNode;
  /** Trong khung khu vực: menu, logo, chân trang đã có sẵn. */
  embedded?: boolean;
}) {
  const Frame = embedded ? 'div' : 'main';
  return (
    <Frame
      className={cn(
        'flex flex-col items-center justify-center gap-10 p-6 text-center',
        embedded ? 'min-h-[60vh]' : 'bg-canvas dot-grid-light min-h-screen',
      )}
    >
      {!embedded && <BrandMark light />}
      <div className="flex max-w-md flex-col items-center gap-3">
        <IconTile tone={Tone.NEUTRAL} className="size-14 rounded-full">
          <Icon className="size-7" aria-hidden />
        </IconTile>
        {code && <p className="font-display text-primary text-5xl font-semibold">{code}</p>}
        <h1 className="font-display text-2xl font-semibold tracking-tight">{title}</h1>
        <div className="text-muted-foreground text-sm">{description}</div>
        <div className="mt-3 flex flex-wrap justify-center gap-2">{actions}</div>
      </div>
      {!embedded && <CopyrightNote />}
    </Frame>
  );
}

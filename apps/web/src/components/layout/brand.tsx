import { APP_NAME } from '@cafe/shared';
import { Coffee } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { IconTile } from '@/components/common/icon-tile';
import { cn } from '@/lib/utils';

export { APP_NAME };
export const COPYRIGHT = `© 2027 ${APP_NAME}`;

/** Chân trang. `onDark` dùng trên nền menu bên. */
export function CopyrightNote({ onDark, className }: { onDark?: boolean; className?: string }) {
  return (
    <p className={cn('text-xs', onDark ? 'text-sidebar-foreground' : 'text-muted-foreground', className)}>
      {COPYRIGHT}
    </p>
  );
}

/** Logo + tên ứng dụng. `light` dùng trên nền sáng. */
export function BrandMark({ light }: { light?: boolean }) {
  const t = useTranslations('app');
  return (
    <div className="flex items-center gap-3">
      <IconTile
        className={cn(
          'size-9 rounded-lg shadow-sm',
          light ? 'bg-primary text-primary-foreground' : 'bg-brand text-brand-foreground',
        )}
      >
        <Coffee className="size-5" aria-hidden />
      </IconTile>
      <span className="leading-tight">
        <span
          className={cn(
            'block text-sm font-semibold tracking-tight whitespace-nowrap',
            light ? 'text-foreground' : 'text-sidebar-strong',
          )}
        >
          {APP_NAME}
        </span>
        <span className={cn('block text-xs', light ? 'text-muted-foreground' : 'text-sidebar-foreground')}>
          {t('tagline')}
        </span>
      </span>
    </div>
  );
}

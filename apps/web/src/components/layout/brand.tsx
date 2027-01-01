import { APP_NAME } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import logo from './logo/pitstop.svg';
import compactLogo from './logo/pitstop-compact.svg';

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
    <div className="flex items-center gap-2.5">
      {/* Bản rút gọn: dòng chữ nhỏ trong logo không đọc được ở cỡ này. Tên đã có ở bên cạnh. */}
      <Image src={compactLogo} alt="" className="size-11 shrink-0" priority />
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

/** Logo đầy đủ, cho chỗ rộng như trang đăng nhập. */
export function BrandLogo({ className }: { className?: string }) {
  return <Image src={logo} alt={APP_NAME} className={className} priority />;
}

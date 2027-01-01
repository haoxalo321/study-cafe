import { APP_NAME } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import logo from './logo/pitstop.svg';
import compactLogo from './logo/pitstop-compact.svg';

export { APP_NAME };
/** Câu trên logo. Thuộc thương hiệu nên không dịch. */
const SLOGAN = 'WorkSpace - Connect';
export const COPYRIGHT = `© 2027 ${APP_NAME}`;

/** Chân trang. `onDark` dùng trên nền menu bên. */
export function CopyrightNote({ onDark, className }: { onDark?: boolean; className?: string }) {
  return (
    <p className={cn('text-xs', onDark ? 'text-sidebar-foreground' : 'text-muted-foreground', className)}>
      {COPYRIGHT}
    </p>
  );
}

/** Logo + tên ứng dụng. `light` dùng trên nền sáng. Trong menu, mô tả phần mềm nằm ở `SidebarFooter`. */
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
          {light ? t('tagline') : SLOGAN}
        </span>
      </span>
    </div>
  );
}

/** Chân menu: tên và mô tả phần mềm. */
export function SidebarFooter() {
  const t = useTranslations('app');
  return (
    <div className="border-sidebar-border text-sidebar-foreground border-t px-5 py-4 text-xs leading-relaxed">
      <div className="text-sidebar-strong font-medium">{APP_NAME}</div>
      {t('tagline')}
    </div>
  );
}

/** Logo đầy đủ, cho chỗ rộng như trang đăng nhập. */
export function BrandLogo({ className }: { className?: string }) {
  return <Image src={logo} alt={APP_NAME} className={className} priority />;
}

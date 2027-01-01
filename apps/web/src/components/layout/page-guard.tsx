'use client';

import { ShieldX } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { EmptyPanel } from '@/components/common/empty-panel';
import { Button } from '@/components/ui/button';
import { canOpenPage } from '@/config/navigation';
import { ROUTES } from '@/config/routes';
import { useCurrentUser } from '@/lib/auth/current-user-context';

/**
 * Người thiếu quyền mở trang bằng đường dẫn thì thấy khối "Không có quyền truy cập" thay vì bảng lỗi 403.
 * Chỉ để hiển thị: quyền thật kiểm ở API.
 */
export function PageGuard({ children }: { children: ReactNode }) {
  const t = useTranslations('nav.forbidden');
  const pathname = usePathname();
  const { permissions } = useCurrentUser();
  if (canOpenPage(permissions, pathname)) return children;
  return (
    <EmptyPanel
      icon={ShieldX}
      title={t('title')}
      description={t('description')}
      action={
        <Button asChild>
          <Link href={ROUTES.HOME}>{t('home')}</Link>
        </Button>
      }
    />
  );
}

import { Armchair } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { EmptyPanel } from '@/components/common/empty-panel';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';

/** Quán chưa có sơ đồ nên chưa giữ chỗ được. */
export function NoFloorPlan() {
  const t = useTranslations('bookings.noPlan');
  return (
    <EmptyPanel
      icon={Armchair}
      title={t('title')}
      description={t('description')}
      action={
        <Button asChild>
          <Link href={ROUTES.FLOOR_PLAN}>{t('open')}</Link>
        </Button>
      }
    />
  );
}

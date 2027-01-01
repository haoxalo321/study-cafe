import type { AuditLogItem } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { PersonCell } from '@/components/common/person-cell';

/** Người thực hiện; việc tự động thì ghi "Hệ thống". */
export function AuditActor({ actor }: Pick<AuditLogItem, 'actor'>) {
  const t = useTranslations('audit-log');
  if (actor) return <PersonCell name={actor.fullName} sub={actor.email} />;
  return <span className="text-muted-foreground text-sm">{t('system')}</span>;
}

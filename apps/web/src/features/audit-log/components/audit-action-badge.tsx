import { AuditAction } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { StatusBadge, Tone } from '@/components/common/status-badge';

const TONE: Record<AuditAction, Tone> = {
  [AuditAction.CREATED]: Tone.SUCCESS,
  [AuditAction.UPDATED]: Tone.INFO,
  [AuditAction.DELETED]: Tone.DANGER,
};

export function AuditActionBadge({ action }: { action: AuditAction }) {
  const t = useTranslations('audit-log');
  return <StatusBadge tone={TONE[action]}>{t(`action.${action}`)}</StatusBadge>;
}

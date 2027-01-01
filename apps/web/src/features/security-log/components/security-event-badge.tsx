import { SecurityEventType, type SecurityLogItem } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { StatusBadge, Tone } from '@/components/common/status-badge';

/** Từ số lần này trở lên trong 10 phút thì đáng ngờ hơn gõ nhầm → đổi màu. */
const SUSPICIOUS_COUNT = 10;

const EVENT_TONE: Record<SecurityEventType, Tone> = {
  [SecurityEventType.LOGIN_SUCCEEDED]: Tone.SUCCESS,
  [SecurityEventType.LOGIN_FAILED]: Tone.WARNING,
  [SecurityEventType.PASSWORD_CHANGED]: Tone.INFO,
  [SecurityEventType.PASSWORD_CHANGE_FAILED]: Tone.WARNING,
  [SecurityEventType.PASSWORD_SET_BY_LINK]: Tone.INFO,
};

export function SecurityEventBadge({ item: { type, count } }: { item: SecurityLogItem }) {
  const t = useTranslations('security-log');
  const label = useTranslations('label');
  return (
    <StatusBadge tone={count >= SUSPICIOUS_COUNT ? Tone.DANGER : EVENT_TONE[type]}>
      {label(`securityEvent.${type}`)}
      {count > 1 && ` · ${t('times', { count })}`}
    </StatusBadge>
  );
}

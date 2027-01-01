import { AccountStatus } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { StatusBadge, Tone } from '@/components/common/status-badge';

const ACCOUNT_TONE: Record<AccountStatus, Tone> = {
  [AccountStatus.INVITED]: Tone.WARNING,
  [AccountStatus.ACTIVE]: Tone.SUCCESS,
  [AccountStatus.LOCKED]: Tone.DANGER,
};

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  const t = useTranslations('label');
  return <StatusBadge tone={ACCOUNT_TONE[status]}>{t(`accountStatus.${status}`)}</StatusBadge>;
}

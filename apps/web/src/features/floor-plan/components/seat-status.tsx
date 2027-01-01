import { useTranslations } from 'next-intl';
import { StatusBadge, Tone } from '@/components/common/status-badge';
import type { DrawnSeat } from '../seat-mark';

export function SeatStatus({ seat }: { seat: Pick<DrawnSeat, 'pauseReason'> }) {
  const t = useTranslations('floor-plan');
  const paused = seat.pauseReason !== null;
  return (
    <StatusBadge tone={paused ? Tone.NEUTRAL : Tone.SUCCESS}>
      {t(paused ? 'status.paused' : 'status.open')}
    </StatusBadge>
  );
}

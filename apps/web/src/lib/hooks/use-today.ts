import { businessDateOf } from '@cafe/shared';
import { useCurrentMinute } from './use-current-minute';

/** Hôm nay theo giờ Việt Nam. Trống lúc dựng ở máy chủ: chưa biết giờ của trình duyệt. */
export function useToday(): string {
  const minute = useCurrentMinute();
  return minute === null ? '' : businessDateOf(minute);
}

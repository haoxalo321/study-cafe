import type { SeatRow } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { useToastMutation } from '@/lib/hooks/use-toast-mutation';
import { floorPlanApi, floorPlanKeys } from '../api/floor-plan.api';

export function useResumeSeat({ id, number }: Pick<SeatRow, 'id' | 'number'>, onDone?: () => void) {
  const t = useTranslations('floor-plan');
  return useToastMutation<void>({
    mutationFn: () => floorPlanApi.resume(id),
    successMessage: t('done.resumed', { number }),
    invalidate: [floorPlanKeys.all],
    onSuccess: onDone,
  });
}

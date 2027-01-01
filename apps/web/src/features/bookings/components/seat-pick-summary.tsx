'use client';

import { Armchair, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Notice } from '@/components/common/notice';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import type { SeatPick } from '../hooks/use-seat-pick';

/** Chỗ sẽ giữ và điều cần biết trước khi lưu. */
export function SeatPickSummary({
  pick,
  guestCount,
  error,
  onApplySuggestion,
}: {
  pick: SeatPick;
  guestCount: number;
  error: string | undefined;
  onApplySuggestion: () => void;
}) {
  const t = useTranslations('bookings');
  const { numbers, suggestion, isSuggested, hasOtherSuggestion, isReady, room, conflict } = pick;
  const chosen = numbers.length > 0;
  const missedZone = isSuggested ? suggestion?.missedZone : null;

  return (
    <section aria-label={t('field.seats')} data-field="seatIds" className="space-y-2">
      <div className="bg-muted/50 flex min-h-12 flex-wrap items-center gap-2 rounded-lg border px-3 py-2">
        <Armchair className="text-primary size-4 shrink-0" aria-hidden />
        <p role="status" className="font-semibold tabular-nums">
          {chosen ? t('seats', { numbers: numbers.join(', ') }) : t('pick.none')}
        </p>
        {chosen && isSuggested ? (
          <span className="text-muted-foreground inline-flex items-center gap-1 text-sm">
            <Sparkles className="size-3.5" aria-hidden />
            {t('pick.suggested')}
          </span>
        ) : (
          hasOtherSuggestion && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="ml-auto max-md:h-10"
              onClick={onApplySuggestion}
            >
              {t('pick.useSuggestion')}
            </Button>
          )
        )}
      </div>
      {conflict ? (
        <Notice alert>{conflict}</Notice>
      ) : chosen && room < guestCount ? (
        <Notice>{t('pick.tooFew', { room })}</Notice>
      ) : missedZone ? (
        <Notice>{t('pick.missedZone', { zone: missedZone })}</Notice>
      ) : !chosen && isReady && !suggestion ? (
        <Notice alert>{t('pick.full')}</Notice>
      ) : (
        <p className="text-muted-foreground text-sm">{t(chosen || isReady ? 'pick.hint' : 'pick.waiting')}</p>
      )}
      {!chosen && <FieldError errors={[{ message: error }]} />}
    </section>
  );
}

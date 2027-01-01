'use client';

import { useTranslations } from 'next-intl';

const HOUR = 60;

/** 240 → "4 giờ", 90 → "1 giờ 30 phút". */
export function useDurationText(): (minutes: number) => string {
  const t = useTranslations('price-list.duration');
  return (minutes) => {
    const [hours, rest] = [Math.floor(minutes / HOUR), minutes % HOUR];
    return [hours > 0 && t('hours', { count: hours }), rest > 0 && t('minutes', { count: rest })]
      .filter(Boolean)
      .join(' ');
  };
}

'use client';

import { useCurrentMinute } from '@/lib/hooks/use-current-minute';
import { useFormat } from '@/lib/i18n/use-format';
import { cn } from '@/lib/utils';

/**
 * Thời gian tương đối ("5 phút trước", "hôm qua") kèm giờ đầy đủ khi rê chuột (`title`) và cho máy đọc (`<time dateTime>`).
 * Tự làm mới mỗi phút. Lúc hydrate hiện giờ đầy đủ rồi mới chuyển sang tương đối — tránh lệch nội dung server/client.
 */
export function RelativeTime({ value, className }: { value: string; className?: string }) {
  const { formatDateTime, formatRelativeTime } = useFormat();
  const now = useCurrentMinute();
  const full = formatDateTime(value);
  return (
    <time dateTime={value} title={full} className={cn('cursor-default', className)}>
      {now === null ? full : formatRelativeTime(value, now)}
    </time>
  );
}

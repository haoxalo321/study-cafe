'use client';

import { MINUTE_MS } from '@cafe/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useCurrentMinute } from '@/lib/hooks/use-current-minute';
import { useRecentlyUsed } from '@/lib/hooks/use-recently-used';
import { bookingKeys, bookingsApi } from '../api/bookings.api';

const IDLE_MS = 5 * MINUTE_MS;

/**
 * Lượt giữ chỗ của một ngày, tự cập nhật mỗi phút khi có người dùng (spec 07 §6). `now`: giờ máy chủ, để trạng thái đúng
 * kể cả khi đồng hồ của thiết bị sai.
 */
export function useBookingDay(date: string) {
  const minute = useCurrentMinute();
  const used = useRecentlyUsed(IDLE_MS);
  const query = useQuery({
    queryKey: bookingKeys.day(date),
    queryFn: () => bookingsApi.day(date),
    enabled: date !== '',
    refetchInterval: used && MINUTE_MS,
  });
  const { data, dataUpdatedAt, refetch } = query;

  // Vừa quay lại trang: hỏi ngay, không chờ hết phút.
  useEffect(() => {
    if (used && date) void refetch({ cancelRefetch: false });
  }, [used, date, refetch]);

  const ahead = data ? Date.parse(data.serverTime) - dataUpdatedAt : 0;
  return { ...query, now: Math.max(minute ?? 0, dataUpdatedAt) + ahead };
}

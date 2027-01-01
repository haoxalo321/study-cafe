import type { BookingStatus } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { BOOKING_LOOK } from '../booking-look';

/** Trạng thái một lượt: biểu tượng như trên sơ đồ và chữ, không có khung để không nhầm với nút ở cùng dòng. */
export function BookingStatusLabel({ status }: { status: BookingStatus }) {
  const label = useTranslations('label');
  const { tone, icon: Icon } = BOOKING_LOOK[status];
  return (
    <Badge variant={tone} className="h-6 border-transparent bg-transparent px-0">
      <Icon aria-hidden />
      {label(`bookingStatus.${status}`)}
    </Badge>
  );
}

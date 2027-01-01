import { BookingStatus } from '@cafe/shared';
import { BellRing, CalendarCheck, Check, CircleX, ClockAlert, type LucideIcon, UserX } from 'lucide-react';
import { Tone } from '@/components/common/status-badge';

/** Mỗi trạng thái một màu kèm một biểu tượng, giống nhau ở danh sách và trên sơ đồ. */
export const BOOKING_LOOK: Record<BookingStatus, { tone: Tone; icon: LucideIcon }> = {
  [BookingStatus.LATE]: { tone: Tone.DANGER, icon: ClockAlert },
  [BookingStatus.SOON]: { tone: Tone.WARNING, icon: BellRing },
  [BookingStatus.BOOKED]: { tone: Tone.INFO, icon: CalendarCheck },
  [BookingStatus.ARRIVED]: { tone: Tone.SUCCESS, icon: Check },
  [BookingStatus.NO_SHOW]: { tone: Tone.NEUTRAL, icon: UserX },
  [BookingStatus.CANCELLED]: { tone: Tone.NEUTRAL, icon: CircleX },
};

/** Khách đang được chờ: nằm trên cùng, luôn hiển thị đủ nội dung. */
export const EXPECTED_STATUSES: readonly BookingStatus[] = [BookingStatus.LATE, BookingStatus.SOON];

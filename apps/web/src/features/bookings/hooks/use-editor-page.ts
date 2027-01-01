import { BookingAction, type BookingItem, canDo } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { NEW_RECORD, SUB_PAGE } from '@/config/routes';
import { useSubPage } from '@/lib/hooks/use-sub-page';
import { useBookingText } from './use-booking-text';

/** Biểu mẫu thêm, sửa, đổi chỗ đang mở theo địa chỉ trang. `title` trống = đang xem danh sách. */
export function useEditorPage({
  items,
  now,
  enabled,
}: {
  items: readonly BookingItem[] | undefined;
  now: number;
  enabled: boolean;
}) {
  const t = useTranslations('bookings');
  const { nameOf } = useBookingText();
  const { page, target, open, close } = useSubPage();
  const [booking, setBooking] = useState<BookingItem>();
  const [hasOpened, setHasOpened] = useState(false);

  // Giữ lượt đang sửa: danh sách tự cập nhật, lượt bị chuyển sang ngày khác thì nội dung đang nhập không được mất.
  const shown =
    booking && booking.id === target
      ? booking
      : items?.find((item) => item.id === target && canDo(BookingAction.EDIT, item, now));
  if (shown !== booking) setBooking(shown);
  const isMoving = page === SUB_PAGE.MOVE;
  const isNew = page === SUB_PAGE.EDIT && target === NEW_RECORD;
  const isOpen = enabled && (isNew || shown !== undefined);
  if (isOpen && !hasOpened) setHasOpened(true);

  const titleOf = () => {
    if (!shown) return t('form.add');
    return isMoving ? t('form.move', { name: nameOf(shown) }) : t('form.edit');
  };
  return {
    title: isOpen ? titleOf() : undefined,
    booking: shown,
    seatsOnly: isMoving,
    hasOpened,
    add: () => open(SUB_PAGE.EDIT, NEW_RECORD),
    edit: ({ id }: BookingItem) => open(SUB_PAGE.EDIT, id),
    move: ({ id }: BookingItem) => open(SUB_PAGE.MOVE, id),
    close,
  };
}

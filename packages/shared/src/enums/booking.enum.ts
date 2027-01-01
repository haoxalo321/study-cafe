/** Cách đóng một lượt giữ chỗ. Chỉ hai cách này được lưu (spec 07 §3). */
export const BookingClosing = { NO_SHOW: 'NO_SHOW', CANCELLED: 'CANCELLED' } as const;
export type BookingClosing = (typeof BookingClosing)[keyof typeof BookingClosing];

/** Trạng thái của lượt giữ chỗ: tính từ các mốc đã lưu và giờ hiện tại, không lưu trong database. */
export const BookingStatus = {
  BOOKED: 'BOOKED',
  SOON: 'SOON',
  LATE: 'LATE',
  ARRIVED: 'ARRIVED',
  ...BookingClosing,
} as const;
export type BookingStatus = (typeof BookingStatus)[keyof typeof BookingStatus];
